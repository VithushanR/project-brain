from datetime import date, datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator
from app.core.config import get_settings
from app.schemas.note import NoteCreate

settings = get_settings()

DocumentType = Literal["proposal", "srs", "scope", "user_stories", "risk_analysis", "test_plan", "general"]
TaskStatus = Literal["backlog", "todo", "in_progress", "review", "done"]
Priority = Literal["low", "medium", "high"]
MilestoneStatus = Literal["not_started", "in_progress", "completed"]


class NonEmptyTitle(BaseModel):
    title: str = Field(max_length=300)

    @field_validator("title")
    @classmethod
    def title_not_empty(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Title cannot be empty")
        return value


class OptionalNonEmptyTitle(BaseModel):
    title: str | None = Field(default=None, max_length=300)

    @field_validator("title")
    @classmethod
    def title_not_empty(cls, value: str | None) -> str | None:
        if value is None:
            return value
        value = value.strip()
        if not value:
            raise ValueError("Title cannot be empty")
        return value


class DocumentCreate(NonEmptyTitle):
    content: str = Field(max_length=settings.max_document_chars)
    type: DocumentType = "general"

    @field_validator("content")
    @classmethod
    def content_not_empty(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Document content cannot be empty")
        return value


class DocumentUpdate(OptionalNonEmptyTitle):
    content: str | None = Field(default=None, max_length=settings.max_document_chars)
    type: DocumentType | None = None


class DocumentRead(DocumentCreate):
    model_config = ConfigDict(from_attributes=True)
    id: int
    project_id: int
    created_at: datetime
    updated_at: datetime


class TaskCreate(NonEmptyTitle):
    description: str | None = Field(default=None, max_length=settings.max_task_description_chars)
    status: TaskStatus = "backlog"
    priority: Priority = "medium"
    due_date: date | None = None


class TaskUpdate(OptionalNonEmptyTitle):
    description: str | None = Field(default=None, max_length=settings.max_task_description_chars)
    status: TaskStatus | None = None
    priority: Priority | None = None
    due_date: date | None = None


class TaskRead(TaskCreate):
    model_config = ConfigDict(from_attributes=True)
    id: int
    project_id: int
    created_at: datetime
    updated_at: datetime


class MilestoneCreate(NonEmptyTitle):
    description: str | None = Field(default=None, max_length=settings.max_milestone_description_chars)
    due_date: date | None = None
    status: MilestoneStatus = "not_started"


class MilestoneUpdate(OptionalNonEmptyTitle):
    description: str | None = Field(default=None, max_length=settings.max_milestone_description_chars)
    due_date: date | None = None
    status: MilestoneStatus | None = None


class MilestoneRead(MilestoneCreate):
    model_config = ConfigDict(from_attributes=True)
    id: int
    project_id: int
    created_at: datetime
    updated_at: datetime


class TimelineItemCreate(NonEmptyTitle):
    description: str | None = Field(default=None, max_length=settings.max_timeline_description_chars)
    workstream: str = Field(default="General", max_length=200)
    start_week: int | None = Field(default=None, ge=1)
    end_week: int | None = Field(default=None, ge=1)
    start_date: date | None = None
    end_date: date | None = None

    @model_validator(mode="after")
    def validate_range(self):
        if self.start_week and self.end_week and self.end_week < self.start_week:
            raise ValueError("End week cannot be before start week")
        if self.start_date and self.end_date and self.end_date < self.start_date:
            raise ValueError("End date cannot be before start date")
        return self


class TimelineItemUpdate(OptionalNonEmptyTitle):
    description: str | None = Field(default=None, max_length=settings.max_timeline_description_chars)
    workstream: str | None = Field(default=None, max_length=200)
    start_week: int | None = Field(default=None, ge=1)
    end_week: int | None = Field(default=None, ge=1)
    start_date: date | None = None
    end_date: date | None = None


class TimelineItemRead(TimelineItemCreate):
    model_config = ConfigDict(from_attributes=True)
    id: int
    project_id: int
    created_at: datetime
    updated_at: datetime


class WorkspaceAction(BaseModel):
    type: Literal["create_document", "create_note", "create_tasks", "create_milestones", "create_timeline_items"]
    document: DocumentCreate | None = None
    note: NoteCreate | None = None
    items: list[dict] = Field(default_factory=list)


class WorkspaceCommand(BaseModel):
    intent: Literal[
        "answer_project_question", "brainstorm", "explain_capabilities",
        "create_document", "create_note", "create_tasks", "create_milestones",
        "create_timeline", "summarize_documents", "identify_risks",
        "general_project_planning",
    ]
    reply: str
    sources: list[int | str | dict[str, Any]] = Field(default_factory=list)
    actions: list[WorkspaceAction] = Field(default_factory=list)
