from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator
from app.core.config import get_settings

settings = get_settings()


class NoteBase(BaseModel):
    title: str | None = Field(default=None, max_length=300)
    content: str = Field(max_length=settings.max_note_chars)

    @field_validator("content")
    @classmethod
    def validate_content(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Note content cannot be empty")
        return value


class NoteCreate(NoteBase):
    pass


class NoteUpdate(BaseModel):
    title: str | None = Field(default=None, max_length=300)
    content: str | None = Field(default=None, max_length=settings.max_note_chars)

    @field_validator("content")
    @classmethod
    def validate_content(cls, value: str | None) -> str | None:
        if value is None:
            return value
        value = value.strip()
        if not value:
            raise ValueError("Note content cannot be empty")
        return value


class NoteRead(NoteBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    project_id: int
    created_at: datetime
    updated_at: datetime
