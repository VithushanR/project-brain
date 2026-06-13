import json

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.routes.projects import get_project_or_404
from app.core.config import get_settings
from app.db.database import get_db
from app.models.chat import ChatMessage
from app.models.chat_summary import ChatSummary
from app.models.note import Note
from app.models.workspace import Document, Milestone, Task, TimelineItem
from app.schemas.chat import ChatMessageRead, ChatRequest, ChatResponse, ChatSource
from app.schemas.workspace import (
    MilestoneCreate, TaskCreate, TimelineItemCreate, WorkspaceCommand,
)
from app.services.context_service import build_extractive_summary, trim_chat_context
from app.services.llm_service import generate_copilot_result
from app.services.rate_limit import is_chat_rate_limited
from app.services.retrieval_service import retrieve_relevant_notes

router = APIRouter(prefix="/projects/{project_id}", tags=["chat"])
NOT_ENOUGH_KNOWLEDGE = "I do not have enough project knowledge to answer that."


def serialize_workspace(project, notes, documents, tasks, milestones, timeline, chats, rolling_summary: str) -> str:
    return json.dumps({
        "project": {"name": project.name, "description": project.description},
        "notes": [{"title": x.title, "content": x.content} for x in notes],
        "documents": [{"title": x.title, "type": x.type, "content": x.content} for x in documents],
        "tasks": [{"title": x.title, "description": x.description, "status": x.status, "priority": x.priority} for x in tasks],
        "milestones": [{"title": x.title, "description": x.description, "status": x.status} for x in milestones],
        "timeline_items": [{"title": x.title, "workstream": x.workstream, "start_week": x.start_week, "end_week": x.end_week} for x in timeline],
        "rolling_chat_summary": rolling_summary,
        "recent_chat": [{"role": x.role, "content": x.content} for x in chats],
    }, default=str)


def local_command(question: str, documents: list[Document]) -> WorkspaceCommand | None:
    lowered = question.lower()
    if "online research" in lowered or "search the web" in lowered or "live research" in lowered:
        return WorkspaceCommand(
            intent="general_project_planning",
            reply="Online research is not connected yet, but I can still help brainstorm using the current project context and general reasoning.",
        )
    if any(phrase in lowered for phrase in ("what can you do", "your capabilities", "how can you help")):
        return WorkspaceCommand(
            intent="explain_capabilities",
            reply="## I can help you\n\n- Improve and brainstorm the project idea\n- Answer questions using the full project workspace\n- Identify risks and planning gaps\n- Create real documents, notes, tasks, milestones, and timelines\n- Summarize saved documents and recommend next steps",
        )
    if "summarize" in lowered and "document" in lowered and not documents:
        return WorkspaceCommand(
            intent="summarize_documents",
            reply="There are no project documents to summarize yet. Create one manually or ask me to generate a project proposal, scope, SRS, or risk analysis.",
        )
    return None


def apply_command(db: Session, project_id: int, command: WorkspaceCommand) -> tuple[dict[str, list], list[str]]:
    created: dict[str, list] = {
        "documents": [], "notes": [], "tasks": [], "milestones": [], "timeline_items": [],
    }
    failures: list[str] = []
    for action in command.actions:
        try:
            if action.type == "create_document" and action.document:
                item = Document(project_id=project_id, **action.document.model_dump())
                db.add(item); created["documents"].append(item)
            elif action.type == "create_note" and action.note:
                item = Note(project_id=project_id, **action.note.model_dump())
                db.add(item); created["notes"].append(item)
            elif action.type == "create_tasks":
                for payload in action.items:
                    item = Task(project_id=project_id, **TaskCreate.model_validate(payload).model_dump())
                    db.add(item); created["tasks"].append(item)
            elif action.type == "create_milestones":
                for payload in action.items:
                    item = Milestone(project_id=project_id, **MilestoneCreate.model_validate(payload).model_dump())
                    db.add(item); created["milestones"].append(item)
            elif action.type == "create_timeline_items":
                for payload in action.items:
                    item = TimelineItem(project_id=project_id, **TimelineItemCreate.model_validate(payload).model_dump())
                    db.add(item); created["timeline_items"].append(item)
        except (TypeError, ValueError):
            failures.append(action.type)
    db.flush()
    return created, failures


def action_summary(created: dict[str, list], failures: list[str]) -> list[str]:
    labels = {
        "documents": "document", "notes": "note", "tasks": "task",
        "milestones": "milestone", "timeline_items": "timeline item",
    }
    summary = [
        f"Created {len(items)} {labels[key]}{'s' if len(items) != 1 else ''}"
        for key, items in created.items() if items
    ]
    if failures:
        summary.append(f"Could not safely execute {len(failures)} malformed action{'s' if len(failures) != 1 else ''}")
    return summary


@router.post("/chat", response_model=ChatResponse)
async def chat(project_id: int, payload: ChatRequest, request: Request, db: Session = Depends(get_db)) -> ChatResponse:
    project = get_project_or_404(project_id, db)
    client_id = request.client.host if request.client else "unknown"
    if is_chat_rate_limited(client_id):
        raise HTTPException(status_code=429, detail="Too many chat requests. Please wait and try again.")
    user_message = ChatMessage(project_id=project_id, role="user", content=payload.message)
    db.add(user_message); db.commit()

    notes = list(db.scalars(select(Note).where(Note.project_id == project_id)))
    documents = list(db.scalars(select(Document).where(Document.project_id == project_id)))
    tasks = list(db.scalars(select(Task).where(Task.project_id == project_id)))
    milestones = list(db.scalars(select(Milestone).where(Milestone.project_id == project_id)))
    timeline = list(db.scalars(select(TimelineItem).where(TimelineItem.project_id == project_id)))
    chats = list(db.scalars(select(ChatMessage).where(ChatMessage.project_id == project_id).order_by(ChatMessage.id)))
    relevant_notes = retrieve_relevant_notes(payload.message, notes)
    summary_record = db.get(ChatSummary, project_id)
    older_chats, recent_chats = trim_chat_context(chats)
    if len(chats) >= get_settings().chat_summary_trigger_messages and older_chats:
        unsummarized = [
            message for message in older_chats
            if message.id > (summary_record.summarized_through_message_id if summary_record else 0)
        ]
        if unsummarized:
            if summary_record is None:
                summary_record = ChatSummary(project_id=project_id)
                db.add(summary_record)
            summary_record.content = build_extractive_summary(unsummarized, summary_record.content)
            summary_record.summarized_through_message_id = unsummarized[-1].id

    context = serialize_workspace(
        project, notes, documents, tasks, milestones, timeline, recent_chats,
        summary_record.content if summary_record else "",
    )
    local = local_command(payload.message, documents)
    result = None if local else await generate_copilot_result(context, payload.message)
    command = local or (result.command if result else None)
    created = {"documents": [], "notes": [], "tasks": [], "milestones": [], "timeline_items": []}
    failures: list[str] = []
    if command:
        created, failures = apply_command(db, project_id, command)
        answer = command.reply
        if command.actions and not any(created.values()):
            answer = "I understood the requested workspace action, but I could not safely save the generated records. Please try again."
    else:
        answer = result.reply if result else NOT_ENOUGH_KNOWLEDGE

    source_ids = [note.id for note in relevant_notes]
    db.add(ChatMessage(project_id=project_id, role="assistant", content=answer, sources=source_ids))
    db.commit()
    return ChatResponse(
        answer=answer,
        sources=[ChatSource(note_id=note.id, title=note.title) for note in relevant_notes],
        error_kind=result.error_kind if result else None,
        action_summary=action_summary(created, failures),
        created_documents=created["documents"],
        created_notes=[{"id": item.id, "title": item.title, "content": item.content} for item in created["notes"]],
        created_tasks=created["tasks"],
        created_milestones=created["milestones"],
        created_timeline_items=created["timeline_items"],
    )


@router.get("/chats", response_model=list[ChatMessageRead])
def list_chats(project_id: int, db: Session = Depends(get_db)) -> list[ChatMessage]:
    get_project_or_404(project_id, db)
    return list(db.scalars(select(ChatMessage).where(ChatMessage.project_id == project_id).order_by(ChatMessage.created_at, ChatMessage.id)))
