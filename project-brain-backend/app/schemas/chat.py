from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.workspace import DocumentRead, MilestoneRead, TaskRead, TimelineItemRead
from app.core.config import get_settings

settings = get_settings()


class ChatRequest(BaseModel):
    message: str = Field(max_length=settings.max_chat_message_chars)

    @field_validator("message")
    @classmethod
    def validate_message(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Chat message cannot be empty")
        return value


class ChatSource(BaseModel):
    source_type: str = "note"
    source_id: str | None = None
    title: str | None
    provider: str = "local"
    url: str | None = None
    note_id: int | None = None


class ChatResponse(BaseModel):
    answer: str
    provider: str
    iq_message: str | None = None
    sources: list[ChatSource]
    error_kind: str | None = None
    action_summary: list[str] = Field(default_factory=list)
    created_documents: list[DocumentRead] = Field(default_factory=list)
    created_notes: list[dict] = Field(default_factory=list)
    created_tasks: list[TaskRead] = Field(default_factory=list)
    created_milestones: list[MilestoneRead] = Field(default_factory=list)
    created_timeline_items: list[TimelineItemRead] = Field(default_factory=list)


class ChatMessageRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    project_id: int
    role: Literal["user", "assistant"]
    content: str
    sources: list[int | dict[str, Any]] | None
    created_at: datetime
