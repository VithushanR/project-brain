from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.routes.projects import get_project_or_404
from app.db.database import get_db
from app.models.chat import ChatMessage
from app.models.note import Note
from app.models.workspace import Document, Milestone, Task, TimelineItem
from app.schemas.chat import ChatMessageRead, ChatRequest, ChatResponse, ChatSource
from app.schemas.workspace import (
    MilestoneCreate, TaskCreate, TimelineItemCreate, WorkspaceCommand,
)
from app.services.iq_service import ProjectIQError, build_project_iq_context
from app.services.llm_service import clean_visible_reply, generate_copilot_result
from app.services.rate_limit import is_chat_rate_limited

router = APIRouter(prefix="/projects/{project_id}", tags=["chat"])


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


@router.post("/chat", response_model=ChatResponse, response_model_exclude_none=True)
async def chat(project_id: int, payload: ChatRequest, request: Request, db: Session = Depends(get_db)) -> ChatResponse:
    project = get_project_or_404(project_id, db)
    client_id = request.client.host if request.client else "unknown"
    if is_chat_rate_limited(client_id):
        raise HTTPException(status_code=429, detail="Too many chat requests. Please wait and try again.")
    user_message = ChatMessage(project_id=project_id, role="user", content=payload.message)
    db.add(user_message); db.commit()

    try:
        iq_context = await build_project_iq_context(project_id, payload.message, db)
    except ProjectIQError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    local = local_command(payload.message, iq_context.documents)
    result = None if local else await generate_copilot_result(iq_context.context_text, payload.message)
    command = local or (result.command if result else None)
    created = {"documents": [], "notes": [], "tasks": [], "milestones": [], "timeline_items": []}
    failures: list[str] = []
    if command:
        created, failures = apply_command(db, project_id, command)
        answer = command.reply
        if command.actions and not any(created.values()):
            answer = "I understood the requested workspace action, but I could not safely save the generated records. Please try again."
    else:
        answer = result.reply if result else "Project Brain could not prepare a response right now."
    answer = clean_visible_reply(answer)

    stored_sources: list[int | dict] = [
        source.note_id
        if source.provider == "local" and source.note_id is not None
        else {
            "source_type": source.source_type,
            "source_id": source.source_id,
            "title": source.title,
            "provider": source.provider,
            "url": source.url,
        }
        for source in iq_context.sources
    ]
    db.add(ChatMessage(project_id=project_id, role="assistant", content=answer, sources=stored_sources))
    db.commit()
    return ChatResponse(
        answer=answer,
        provider=iq_context.provider,
        iq_message=iq_context.warning,
        sources=[
            ChatSource(note_id=source.note_id, title=source.title)
            if source.provider == "local"
            else ChatSource(**source.__dict__)
            for source in iq_context.sources
        ],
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
