"""Pydantic contracts for the meetings API.

Every model serialises to camelCase (``starts_at`` → ``startsAt``) so the
TypeScript client can consume the responses directly, while still accepting
snake_case input for convenience.
"""

import re
from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")

SORT_CHOICES = ("newest", "oldest")


class APIModel(BaseModel):
    """Base model: camelCase aliases, ORM-friendly, populated by name."""

    model_config = ConfigDict(
        alias_generator=lambda name: _to_camel(name),
        populate_by_name=True,
        from_attributes=True,
    )


def _to_camel(name: str) -> str:
    first, *rest = name.split("_")
    return first + "".join(part.capitalize() for part in rest)


# ---------------------------------------------------------------------------
# Participants
# ---------------------------------------------------------------------------


class ParticipantInput(BaseModel):
    """Name + email pair accepted when creating or updating a meeting."""

    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=1, max_length=120)
    email: str = Field(min_length=3, max_length=255)
    title: str | None = Field(default=None, max_length=120)
    role: str | None = Field(default=None, max_length=40)

    @field_validator("name", "email")
    @classmethod
    def strip_blank(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("must not be blank")
        return cleaned

    @field_validator("email")
    @classmethod
    def valid_email(cls, value: str) -> str:
        if not EMAIL_PATTERN.match(value):
            raise ValueError("must be a valid email address")
        return value.lower()


class ParticipantOut(APIModel):
    id: str
    name: str
    email: str
    title: str | None = None
    role: str | None = None


# ---------------------------------------------------------------------------
# Meetings
# ---------------------------------------------------------------------------


class MeetingCreate(APIModel):
    title: str = Field(min_length=1, max_length=255)
    description: str | None = Field(default=None, max_length=4000)
    starts_at: datetime
    duration_minutes: int = Field(default=30, ge=1, le=1440)
    participants: list[ParticipantInput] = Field(min_length=1)
    topics: list[str] = Field(default_factory=list, max_length=10)

    @field_validator("title")
    @classmethod
    def title_not_blank(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("must not be blank")
        return cleaned

    @field_validator("topics")
    @classmethod
    def clean_topics(cls, value: list[str]) -> list[str]:
        cleaned = [topic.strip().lower() for topic in value if topic.strip()]
        return list(dict.fromkeys(cleaned))


class MeetingUpdate(APIModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = Field(default=None, max_length=4000)
    starts_at: datetime | None = None
    duration_minutes: int | None = Field(default=None, ge=1, le=1440)
    participants: list[ParticipantInput] | None = Field(default=None, min_length=1)
    topics: list[str] | None = None

    @field_validator("title")
    @classmethod
    def title_not_blank(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("must not be blank")
        return cleaned

    @field_validator("topics")
    @classmethod
    def clean_topics(cls, value: list[str] | None) -> list[str] | None:
        if value is None:
            return None
        cleaned = [topic.strip().lower() for topic in value if topic.strip()]
        return list(dict.fromkeys(cleaned))


ProcessingStage = Literal[
    "uploaded", "processing", "transcribed", "summarizing", "completed", "failed"
]


class MeetingOut(APIModel):
    """Meeting metadata + participants, used by list and detail endpoints."""

    id: str
    owner_id: str
    title: str
    description: str | None = None
    starts_at: datetime
    duration_minutes: int
    status: str
    participant_count: int = 0
    participants: list[ParticipantOut] = Field(default_factory=list)
    topics: list[str] = Field(default_factory=list)
    has_audio: bool = False
    audio_original_name: str | None = None
    audio_content_type: str | None = None
    audio_size_bytes: int | None = None
    audio_updated_at: datetime | None = None
    audio_duration_seconds: float | None = None
    # Background transcription → summary pipeline state (null for manual meetings).
    transcription_status: str | None = None
    transcription_provider: str | None = None
    transcription_language: str | None = None
    transcription_error: str | None = None
    summary_status: str | None = None
    summary_error: str | None = None
    processing_error_stage: str | None = None
    processing_stage: ProcessingStage | None = None
    processing_attempts: int = 0
    processing_started_at: datetime | None = None
    processing_completed_at: datetime | None = None
    created_at: datetime
    updated_at: datetime


class MeetingListResponse(APIModel):
    items: list[MeetingOut]
    total: int
    page: int
    limit: int
    pages: int


# ---------------------------------------------------------------------------
# Transcript, summary, action items
# ---------------------------------------------------------------------------


class TranscriptSegmentOut(APIModel):
    id: str
    sequence: int
    speaker_name: str
    participant_id: str | None = None
    start_seconds: int
    end_seconds: int
    text: str
    # True when the timing was generated for imported text that had no timestamps.
    timestamps_estimated: bool = False


class TranscriptResponse(APIModel):
    meeting_id: str
    meeting_title: str
    total: int
    segments: list[TranscriptSegmentOut]


class SummaryOut(APIModel):
    id: str
    meeting_id: str
    content: str
    key_points: str | None = None
    decisions: str | None = None
    next_steps: str | None = None
    generated_by: str | None = None
    created_at: datetime
    updated_at: datetime


ActionItemStatus = Literal["open", "in_progress", "done"]


class ActionItemOut(APIModel):
    id: str
    meeting_id: str
    title: str
    description: str | None = None
    assignee_id: str | None = None
    assignee: ParticipantOut | None = None
    due_date: date | None = None
    status: str
    position: int
    created_at: datetime
    updated_at: datetime


class ActionItemListResponse(APIModel):
    meeting_id: str
    total: int
    items: list[ActionItemOut]


class ActionItemCreate(APIModel):
    title: str = Field(min_length=1, max_length=255)
    description: str | None = Field(default=None, max_length=2000)
    assignee_id: str | None = None
    due_date: date | None = None
    status: ActionItemStatus = "open"

    @field_validator("title")
    @classmethod
    def title_not_blank(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("must not be blank")
        return cleaned


class ActionItemUpdate(APIModel):
    """Partial update; only fields present in the request body change."""

    title: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = Field(default=None, max_length=2000)
    assignee_id: str | None = None
    due_date: date | None = None
    status: ActionItemStatus | None = None

    @field_validator("title")
    @classmethod
    def title_not_blank(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("must not be blank")
        return cleaned


class TopicOut(APIModel):
    """A topic as it appears in one meeting, with optional chapter timing."""

    id: str
    name: str
    description: str | None = None
    start_seconds: int | None = None
    end_seconds: int | None = None


class TopicListResponse(APIModel):
    meeting_id: str
    total: int
    items: list[TopicOut]


class GenerationStats(APIModel):
    action_items_added: int
    action_items_updated: int
    topics_added: int
    chapters_total: int


class MeetingIntelligenceOut(APIModel):
    """Result of an AI generation run: the saved summary, tasks and chapters."""

    meeting_id: str
    summary: SummaryOut
    action_items: list[ActionItemOut]
    topics: list[TopicOut]
    stats: GenerationStats
    # Set when Gemini was unavailable and a labelled local fallback was saved.
    notice: str | None = None


class MessageResponse(APIModel):
    """Small envelope for acknowledgements such as DELETE."""

    detail: str
