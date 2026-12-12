"""Contracts for global search and the topic directory."""

from datetime import datetime
from typing import Literal

from pydantic import Field

from app.schemas.meeting import APIModel

SearchMatchKind = Literal["title", "participant", "transcript", "summary", "topic"]


class SearchMatchOut(APIModel):
    """One reason a meeting matched, with a short excerpt when useful."""

    kind: SearchMatchKind
    label: str
    snippet: str | None = None
    start_seconds: int | None = None


class SearchResultOut(APIModel):
    meeting_id: str
    title: str
    starts_at: datetime
    duration_minutes: int
    participants: list[str] = Field(default_factory=list)
    matches: list[SearchMatchOut] = Field(default_factory=list)


class SearchResponse(APIModel):
    query: str
    total: int
    items: list[SearchResultOut]


class TopicCountOut(APIModel):
    name: str
    count: int


class TopicDirectoryResponse(APIModel):
    total: int
    items: list[TopicCountOut]
