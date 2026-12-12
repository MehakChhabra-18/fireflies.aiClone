"""Contracts for Notebook notes, tags and meeting links."""

from datetime import datetime
from typing import Literal

from pydantic import Field, field_validator

from app.schemas.meeting import APIModel

NoteSource = Literal["manual", "meeting", "transcript", "summary"]
NoteSort = Literal["updated", "created", "title"]
NoteCategory = Literal["personal", "meeting"]

MAX_CONTENT_CHARS = 200_000
MAX_TAGS = 12


def _clean_title(value: str) -> str:
    cleaned = value.strip()
    if not cleaned:
        raise ValueError("must not be blank")
    return cleaned


def _clean_tags(value: list[str] | None) -> list[str] | None:
    if value is None:
        return None
    cleaned = [tag.strip().lower() for tag in value if tag.strip()]
    return list(dict.fromkeys(cleaned))[:MAX_TAGS]


class NoteCreate(APIModel):
    title: str = Field(min_length=1, max_length=255)
    content: str = Field(default="", max_length=MAX_CONTENT_CHARS)
    meeting_id: str | None = Field(default=None, max_length=36)
    is_pinned: bool = False
    tags: list[str] = Field(default_factory=list, max_length=MAX_TAGS)
    source: NoteSource = "manual"
    source_segment_id: str | None = Field(default=None, max_length=36)
    source_start_seconds: int | None = Field(default=None, ge=0)

    @field_validator("title")
    @classmethod
    def title_not_blank(cls, value: str) -> str:
        return _clean_title(value)

    @field_validator("tags")
    @classmethod
    def clean_tags(cls, value: list[str]) -> list[str]:
        return _clean_tags(value) or []


class NoteUpdate(APIModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    content: str | None = Field(default=None, max_length=MAX_CONTENT_CHARS)
    meeting_id: str | None = Field(default=None, max_length=36)
    is_pinned: bool | None = None
    tags: list[str] | None = Field(default=None, max_length=MAX_TAGS)
    source: NoteSource | None = None
    source_segment_id: str | None = Field(default=None, max_length=36)
    source_start_seconds: int | None = Field(default=None, ge=0)

    @field_validator("title")
    @classmethod
    def title_not_blank(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return _clean_title(value)

    @field_validator("tags")
    @classmethod
    def clean_tags(cls, value: list[str] | None) -> list[str] | None:
        return _clean_tags(value)


class NoteMeetingOut(APIModel):
    id: str
    title: str
    starts_at: datetime


class NoteTagOut(APIModel):
    id: str
    name: str


class NoteOut(APIModel):
    id: str
    user_id: str
    meeting_id: str | None = None
    title: str
    content: str
    category: NoteCategory
    is_pinned: bool
    source: NoteSource
    source_segment_id: str | None = None
    source_start_seconds: int | None = None
    meeting: NoteMeetingOut | None = None
    tags: list[NoteTagOut] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime


class NoteListResponse(APIModel):
    items: list[NoteOut]
    total: int
    page: int
    limit: int
    pages: int


class TagCreate(APIModel):
    name: str = Field(min_length=1, max_length=40)

    @field_validator("name")
    @classmethod
    def name_not_blank(cls, value: str) -> str:
        cleaned = value.strip().lower()
        if not cleaned:
            raise ValueError("must not be blank")
        return cleaned


class TagOut(APIModel):
    id: str
    name: str
    note_count: int = 0


class TagListResponse(APIModel):
    items: list[TagOut]
    total: int
