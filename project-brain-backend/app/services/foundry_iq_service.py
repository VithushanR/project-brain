"""Microsoft-backed Project IQ retrieval using Azure AI Search REST APIs."""

from __future__ import annotations

from collections import Counter
from dataclasses import dataclass
from datetime import date, datetime, timezone
import json
import logging
from typing import Any

import httpx
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.note import Note
from app.models.project import Project
from app.models.workspace import Document, Milestone, Task, TimelineItem

logger = logging.getLogger(__name__)

FOUNDRY_NOT_CONFIGURED = (
    "Foundry IQ provider is selected, but Azure AI Search is not configured. "
    "Please set AZURE_SEARCH_ENDPOINT, AZURE_SEARCH_API_KEY, and AZURE_SEARCH_INDEX_NAME."
)


class FoundryIQError(RuntimeError):
    pass


class FoundryIQRequestError(FoundryIQError):
    def __init__(self, status_code: int, response_body: str):
        super().__init__(f"Foundry IQ Azure AI Search request failed with status {status_code}.")
        self.status_code = status_code
        self.response_body = response_body


class FoundryIQUploadRejected(FoundryIQError):
    pass


@dataclass
class FoundrySource:
    source_type: str
    source_id: str
    title: str
    snippet: str
    url: str
    provider: str = "foundry"


@dataclass
class FoundryRetrieval:
    provider: str
    query: str
    sources: list[FoundrySource]
    context_text: str


def is_configured() -> bool:
    settings = get_settings()
    required = (
        settings.azure_search_endpoint,
        settings.azure_search_api_key,
        settings.azure_search_index_name,
    )
    return all(value is not None and value.strip() for value in required)


def _configuration() -> tuple[str, str, str, str]:
    settings = get_settings()
    if not is_configured():
        raise FoundryIQError(FOUNDRY_NOT_CONFIGURED)
    return (
        settings.azure_search_endpoint.rstrip("/"),  # type: ignore[union-attr]
        settings.azure_search_api_key,  # type: ignore[return-value]
        settings.azure_search_index_name,
        settings.azure_search_api_version,
    )


def _request(method: str, path: str, *, payload: dict[str, Any] | None = None) -> dict[str, Any]:
    endpoint, api_key, _, api_version = _configuration()
    try:
        response = httpx.request(
            method,
            f"{endpoint}{path}",
            params={"api-version": api_version},
            headers={"api-key": api_key, "Content-Type": "application/json"},
            json=payload,
            timeout=30,
        )
    except httpx.HTTPError as exc:
        raise FoundryIQError("Foundry IQ could not reach Azure AI Search. Please try again.") from exc
    if response.is_error:
        response_body = response.text[:8000]
        logger.error(
            "Azure Search request failed: method=%s path=%s status=%s response=%s",
            method,
            path,
            response.status_code,
            response_body,
        )
        raise FoundryIQRequestError(response.status_code, response_body)
    return response.json() if response.content else {}


def _index_fields() -> list[dict[str, Any]]:
    return [
        {"name": "id", "type": "Edm.String", "key": True, "filterable": True},
        {"name": "project_id", "type": "Edm.String", "filterable": True},
        {"name": "source_type", "type": "Edm.String", "filterable": True},
        {"name": "source_id", "type": "Edm.String", "filterable": True},
        {"name": "title", "type": "Edm.String", "searchable": True},
        {"name": "content", "type": "Edm.String", "searchable": True},
        {"name": "summary", "type": "Edm.String", "searchable": True},
        {"name": "url", "type": "Edm.String"},
        {"name": "updated_at", "type": "Edm.String", "filterable": True},
        {"name": "metadata_json", "type": "Edm.String"},
    ]


def validate_index_schema(index: dict[str, Any]) -> None:
    fields = {
        str(field.get("name")): field
        for field in index.get("fields", [])
        if isinstance(field, dict) and field.get("name")
    }
    required = {field["name"] for field in _index_fields()}
    missing = sorted(required - fields.keys())
    invalid: list[str] = []
    if missing:
        invalid.append(f"missing fields: {', '.join(missing)}")
    if not fields.get("id", {}).get("key"):
        invalid.append("id must be the key")
    for name in ("project_id", "source_type", "source_id", "updated_at"):
        if name in fields and not fields[name].get("filterable"):
            invalid.append(f"{name} must be filterable")
    for name in ("title", "content", "summary"):
        if name in fields and not fields[name].get("searchable"):
            invalid.append(f"{name} must be searchable")
    updated_at_type = fields.get("updated_at", {}).get("type")
    if updated_at_type not in {None, "Edm.String", "Edm.DateTimeOffset"}:
        invalid.append("updated_at must be a string or datetime field")
    if invalid:
        raise FoundryIQError("Azure Search index schema is incompatible: " + "; ".join(invalid) + ".")


def ensure_index_exists() -> None:
    _, _, index_name, _ = _configuration()
    try:
        index = _request("GET", f"/indexes/{index_name}")
    except FoundryIQRequestError as exc:
        if exc.status_code != 404:
            raise
        index = _request("PUT", f"/indexes/{index_name}", payload={"name": index_name, "fields": _index_fields()})
    validate_index_schema(index)


def _iso(value: datetime | date | None) -> str:
    if value is None:
        return datetime.now(timezone.utc).isoformat()
    if isinstance(value, date) and not isinstance(value, datetime):
        return datetime.combine(value, datetime.min.time(), timezone.utc).isoformat()
    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)
    return value.isoformat()


def _document(project: Project, source_type: str, source_id: str, title: str, content: str, updated_at: datetime | date | None, metadata: dict[str, Any]) -> dict[str, Any]:
    is_project = source_type == "project"
    return {
        "@search.action": "mergeOrUpload",
        "id": f"project-{project.id}-root" if is_project else f"project-{project.id}-{source_type}-{source_id}",
        "project_id": str(project.id),
        "source_type": source_type,
        "source_id": source_id,
        "title": title,
        "content": content or "",
        "summary": f"Project overview for {project.name}" if is_project else (content or "")[:500],
        "url": f"projectbrain://projects/{project.id}" if is_project else f"projectbrain://projects/{project.id}/{source_type}/{source_id}",
        "updated_at": _iso(updated_at),
        "metadata_json": json.dumps({"workspace": project.name, **metadata}, default=str),
    }


def collect_project_documents(db: Session, project: Project) -> list[dict[str, Any]]:
    project_id = project.id
    items = [_document(project, "project", str(project.id), project.name, project.description or "", project.updated_at, {})]
    for note in db.scalars(select(Note).where(Note.project_id == project_id)):
        items.append(_document(project, "note", str(note.id), note.title or "Untitled note", note.content, note.updated_at, {}))
    for doc in db.scalars(select(Document).where(Document.project_id == project_id)):
        items.append(_document(project, "document", str(doc.id), doc.title, doc.content, doc.updated_at, {"type": doc.type}))
    for task in db.scalars(select(Task).where(Task.project_id == project_id)):
        content = f"{task.description or ''}\nStatus: {task.status}\nPriority: {task.priority}\nDue: {task.due_date or 'none'}"
        items.append(_document(project, "task", str(task.id), task.title, content, task.updated_at, {"status": task.status, "priority": task.priority}))
    for milestone in db.scalars(select(Milestone).where(Milestone.project_id == project_id)):
        content = f"{milestone.description or ''}\nStatus: {milestone.status}\nDue: {milestone.due_date or 'none'}"
        items.append(_document(project, "milestone", str(milestone.id), milestone.title, content, milestone.updated_at, {"status": milestone.status}))
    for item in db.scalars(select(TimelineItem).where(TimelineItem.project_id == project_id)):
        content = f"{item.description or ''}\nWorkstream: {item.workstream}\nWeeks: {item.start_week or '?'}-{item.end_week or item.start_week or '?'}"
        items.append(_document(project, "timeline", str(item.id), item.title, content, item.updated_at, {"workstream": item.workstream}))
    return items


SEARCH_DOCUMENT_FIELDS = (
    "id",
    "project_id",
    "source_type",
    "source_id",
    "title",
    "content",
    "summary",
    "url",
    "updated_at",
    "metadata_json",
)


def clean_search_doc(raw_doc: dict[str, Any]) -> dict[str, str]:
    metadata_json = raw_doc.get("metadata_json")
    if not isinstance(metadata_json, str):
        metadata_json = json.dumps(raw_doc.get("metadata") or {}, default=str)
    cleaned = {
        "@search.action": "mergeOrUpload",
        **{
            field: str(metadata_json if field == "metadata_json" else raw_doc.get(field) or "")
            for field in SEARCH_DOCUMENT_FIELDS
        },
    }
    cleaned["title"] = cleaned["title"] or "Untitled"
    return cleaned


def sync_project(db: Session, project: Project) -> dict[str, Any]:
    ensure_index_exists()
    _, _, index_name, _ = _configuration()
    documents = [
        cleaned
        for raw in collect_project_documents(db, project)
        if (cleaned := clean_search_doc(raw))["id"] and cleaned["project_id"]
    ]
    upload_path = f"/indexes('{index_name}')/docs/search.index"
    try:
        result = _request("POST", upload_path, payload={"value": documents})
    except FoundryIQRequestError as exc:
        raise FoundryIQUploadRejected(
            "Azure Search rejected the upload request. Check backend logs for the sanitized Azure error body."
        ) from exc
    failures = [item for item in result.get("value", []) if item.get("status") is False]
    if failures:
        logger.error("Azure Search document upload returned failures: %s", json.dumps(failures)[:8000])
        raise FoundryIQUploadRejected(
            "Azure Search rejected the upload request. Check backend logs for the sanitized Azure error body."
        )
    raw_counts = Counter(item["source_type"] for item in documents)
    counts = {
        "project": raw_counts["project"],
        "notes": raw_counts["note"],
        "documents": raw_counts["document"],
        "tasks": raw_counts["task"],
        "milestones": raw_counts["milestone"],
        "timeline": raw_counts["timeline"],
    }
    return {
        "provider": "foundry",
        "configured": True,
        "project_id": project.id,
        "index_name": index_name,
        "synced": True,
        "items_indexed": len(documents),
        "sources": dict(counts),
    }


def retrieve_project_context(project_id: int, query: str, top_k: int = 8) -> FoundryRetrieval:
    _, _, index_name, _ = _configuration()
    path = f"/indexes('{index_name}')/docs/search"

    def search(search_text: str, top: int) -> list[dict[str, Any]]:
        result = _request("POST", path, payload={
            "search": search_text,
            "filter": f"project_id eq '{project_id}'",
            "top": top,
            "select": ",".join(SEARCH_DOCUMENT_FIELDS),
        })
        return result.get("value", [])

    items = search(query, top_k)
    if not items:
        priority = {"project": 0, "document": 1, "note": 2, "milestone": 3, "task": 4, "timeline": 5}
        items = sorted(
            search("*", max(top_k * 3, top_k)),
            key=lambda item: priority.get(str(item.get("source_type", "")), 99),
        )[:top_k]

    sources: list[FoundrySource] = []
    for item in items:
        highlights = item.get("@search.highlights") or {}
        snippets = highlights.get("content") or highlights.get("summary") or []
        snippet = " ... ".join(snippets) if snippets else (item.get("summary") or item.get("content") or "")[:1200]
        sources.append(FoundrySource(
            source_type=str(item.get("source_type", "project")),
            source_id=str(item.get("source_id", "")),
            title=str(item.get("title", "Untitled source")),
            snippet=snippet,
            url=str(item.get("url", "")),
        ))
    context = "\n\n".join(
        f"Source: {source.title} ({source.source_type})\n{source.snippet}" for source in sources
    )
    return FoundryRetrieval(provider="foundry", query=query, sources=sources, context_text=context)
