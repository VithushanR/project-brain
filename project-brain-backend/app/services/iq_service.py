"""Project IQ provider abstraction for grounded Copilot context."""

from __future__ import annotations

from dataclasses import dataclass
import asyncio
import json
import logging
import re

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.chat import ChatMessage
from app.models.chat_summary import ChatSummary
from app.models.note import Note
from app.models.project import Project
from app.models.workspace import Document, Milestone, Task, TimelineItem
from app.services.context_service import build_extractive_summary, trim_chat_context
from app.services.foundry_iq_service import (
    FoundryIQError,
    is_configured as foundry_is_configured,
    retrieve_project_context,
)
from app.services.retrieval_service import retrieve_relevant_notes

logger = logging.getLogger(__name__)


class ProjectIQError(RuntimeError):
    """Safe provider-neutral Project IQ error for API routes."""


@dataclass
class ProjectIQSource:
    source_type: str
    source_id: str
    title: str
    provider: str
    url: str | None = None
    note_id: int | None = None


@dataclass
class ProjectIQContext:
    context_text: str
    relevant_notes: list[Note]
    documents: list[Document]
    provider: str
    sources: list[ProjectIQSource]
    warning: str | None = None


def _active_project_baseline(db: Session, project: Project) -> tuple[dict, list[Document]]:
    project_id = project.id
    notes = list(db.scalars(select(Note).where(Note.project_id == project_id)))
    documents = list(db.scalars(select(Document).where(Document.project_id == project_id)))
    tasks = list(db.scalars(select(Task).where(Task.project_id == project_id)))
    milestones = list(db.scalars(select(Milestone).where(Milestone.project_id == project_id)))
    timeline = list(db.scalars(select(TimelineItem).where(TimelineItem.project_id == project_id)))
    summary = db.get(ChatSummary, project_id)
    return {
        "id": project.id,
        "name": project.name,
        "description": project.description or "",
        "latest_summary": summary.content if summary else "",
        "workspace_counts": {
            "notes": len(notes),
            "documents": len(documents),
            "tasks": len(tasks),
            "milestones": len(milestones),
            "timeline": len(timeline),
        },
        "reference_instruction": (
            "This is the active project workspace. User references such as 'this idea', "
            "'this project', 'it', and 'improve this' refer to this active project unless stated otherwise."
        ),
    }, documents


def _enrich_foundry_query(query: str, project: Project) -> str:
    stop_words = {
        "about", "after", "again", "also", "and", "are", "been", "being", "from",
        "have", "into", "more", "project", "that", "the", "their", "this", "with",
    }
    description_words = re.findall(r"[A-Za-z0-9][A-Za-z0-9-]{2,}", project.description or "")
    important_words: list[str] = []
    seen_words: set[str] = set()
    for word in description_words:
        lowered = word.lower()
        if lowered not in stop_words and lowered not in seen_words:
            important_words.append(word)
            seen_words.add(lowered)
        if len(important_words) >= 24:
            break
    return " ".join(part for part in [query.strip(), project.name, " ".join(important_words)] if part)


def get_iq_status() -> dict[str, str | bool]:
    configured = get_settings().iq_provider.strip().lower() or "local"
    if configured == "local":
        return {
            "configured_provider": "local",
            "effective_provider": "local",
            "configured": True,
            "message": "Local Project IQ uses saved workspace data and does not require external sync.",
        }
    if configured == "foundry":
        if foundry_is_configured():
            return {
                "configured_provider": "foundry",
                "effective_provider": "foundry",
                "configured": True,
                "message": "Foundry IQ provider configured through Azure AI Search.",
            }
        return {
            "configured_provider": "foundry",
            "effective_provider": "unavailable",
            "configured": False,
            "message": "Foundry IQ provider is selected, but Azure AI Search is not configured.",
        }
    return {
        "configured_provider": configured,
        "effective_provider": "local",
        "configured": False,
        "message": f"Unsupported IQ provider '{configured}'. Falling back to local Project IQ context.",
    }


async def build_project_iq_context(
    project_id: int,
    query: str,
    db: Session,
) -> ProjectIQContext:
    """Build grounded project context through the configured Project IQ provider."""
    project = db.get(Project, project_id)
    if project is None:
        raise ValueError(f"Project {project_id} does not exist.")
    provider = get_settings().iq_provider.strip().lower() or "local"
    if provider == "foundry":
        baseline, documents = _active_project_baseline(db, project)
        enriched_query = _enrich_foundry_query(query, project)
        try:
            retrieval = await asyncio.to_thread(retrieve_project_context, project.id, enriched_query)
        except FoundryIQError as exc:
            raise ProjectIQError(str(exc)) from exc
        sources = [ProjectIQSource(
            source_type="active project context",
            source_id=str(project.id),
            title=project.name,
            provider="active_project",
            url=f"projectbrain://projects/{project.id}",
        )] + [
            ProjectIQSource(
                source_type=source.source_type,
                source_id=source.source_id,
                title=source.title,
                provider="foundry",
                url=source.url,
                note_id=int(source.source_id) if source.source_type == "note" and source.source_id.isdigit() else None,
            )
            for source in retrieval.sources
        ]
        context = json.dumps({
            "project_iq": {
                "configured_provider": "foundry",
                "effective_provider": "foundry",
                "grounding_instruction": (
                    "Use the active project baseline first to understand the current project and "
                    "resolve references such as 'this idea' or 'this project'. Use Microsoft-backed "
                    "Azure AI Search sources as grounded supporting context. If search sources are "
                    "limited, still provide helpful planning suggestions from the project name and "
                    "description. Do not ask what the project is when the baseline provides it."
                ),
                "azure_search_matches_found": bool(retrieval.sources),
            },
            "active_project": baseline,
            "retrieved_sources": retrieval.context_text,
        })
        return ProjectIQContext(
            context_text=context,
            relevant_notes=[],
            documents=documents,
            provider="foundry",
            sources=sources,
            warning=(
                None
                if retrieval.sources
                else "Project IQ used active project context. No Azure Search matches were found for this prompt."
            ),
        )
    if provider not in {"local", ""}:
        logger.warning("Unsupported IQ provider '%s'; using local provider", provider)
    return _build_local_project_iq_context(db, project, query, configured_provider=provider, warning=None)


def _build_local_project_iq_context(
    db: Session,
    project: Project,
    question: str,
    configured_provider: str,
    warning: str | None,
) -> ProjectIQContext:
    project_id = project.id
    notes = list(db.scalars(select(Note).where(Note.project_id == project_id)))
    documents = list(db.scalars(select(Document).where(Document.project_id == project_id)))
    tasks = list(db.scalars(select(Task).where(Task.project_id == project_id)))
    milestones = list(db.scalars(select(Milestone).where(Milestone.project_id == project_id)))
    timeline = list(db.scalars(select(TimelineItem).where(TimelineItem.project_id == project_id)))
    chats = list(
        db.scalars(
            select(ChatMessage)
            .where(ChatMessage.project_id == project_id)
            .order_by(ChatMessage.id)
        )
    )
    relevant_notes = retrieve_relevant_notes(question, notes)
    summary_record = db.get(ChatSummary, project_id)
    older_chats, recent_chats = trim_chat_context(chats)
    if len(chats) >= get_settings().chat_summary_trigger_messages and older_chats:
        summarized_through = summary_record.summarized_through_message_id if summary_record else 0
        unsummarized = [message for message in older_chats if message.id > summarized_through]
        if unsummarized:
            if summary_record is None:
                summary_record = ChatSummary(project_id=project_id)
                db.add(summary_record)
            summary_record.content = build_extractive_summary(unsummarized, summary_record.content)
            summary_record.summarized_through_message_id = unsummarized[-1].id

    context = json.dumps(
        {
            "project_iq": {
                "configured_provider": configured_provider,
                "effective_provider": "local",
                "grounding_instruction": (
                    "You are using the local Project IQ Layer built from saved project workspace data."
                ),
                "grounding_scope": [
                    "project",
                    "notes",
                    "documents",
                    "tasks",
                    "milestones",
                    "timeline_items",
                    "rolling_chat_summary",
                    "recent_chat",
                ],
            },
            "active_project": {
                "id": project.id,
                "name": project.name,
                "description": project.description or "",
                "latest_summary": summary_record.content if summary_record else "",
                "workspace_counts": {
                    "notes": len(notes),
                    "documents": len(documents),
                    "tasks": len(tasks),
                    "milestones": len(milestones),
                    "timeline": len(timeline),
                },
                "reference_instruction": (
                    "This is the active project workspace. User references such as 'this idea', "
                    "'this project', 'it', and 'improve this' refer to this active project unless stated otherwise."
                ),
            },
            "project": {"name": project.name, "description": project.description},
            "notes": [{"title": item.title, "content": item.content} for item in notes],
            "documents": [
                {"title": item.title, "type": item.type, "content": item.content}
                for item in documents
            ],
            "tasks": [
                {
                    "title": item.title,
                    "description": item.description,
                    "status": item.status,
                    "priority": item.priority,
                    "due_date": item.due_date,
                }
                for item in tasks
            ],
            "milestones": [
                {
                    "title": item.title,
                    "description": item.description,
                    "status": item.status,
                    "due_date": item.due_date,
                }
                for item in milestones
            ],
            "timeline_items": [
                {
                    "title": item.title,
                    "description": item.description,
                    "workstream": item.workstream,
                    "start_week": item.start_week,
                    "end_week": item.end_week,
                    "start_date": item.start_date,
                    "end_date": item.end_date,
                }
                for item in timeline
            ],
            "rolling_chat_summary": summary_record.content if summary_record else "",
            "recent_chat": [
                {"role": item.role, "content": item.content} for item in recent_chats
            ],
        },
        default=str,
    )
    return ProjectIQContext(
        context_text=context,
        relevant_notes=relevant_notes,
        documents=documents,
        provider="local",
        sources=[
            ProjectIQSource(
                source_type="note",
                source_id=str(note.id),
                title=note.title or "Untitled note",
                provider="local",
                url=f"projectbrain://projects/{project.id}/note/{note.id}",
                note_id=note.id,
            )
            for note in relevant_notes
        ],
        warning=warning,
    )
