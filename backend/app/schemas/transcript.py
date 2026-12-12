"""Request and response contracts for transcript import (preview and create)."""

from datetime import datetime
from typing import Literal

from pydantic import Field, field_validator

from app.schemas.meeting import EMAIL_PATTERN, APIModel, MeetingOut

ImportFormatIn = Literal["auto", "txt", "vtt", "json"]

MAX_CONTENT_CHARS = 2_000_000


class ImportParticipantIn(APIModel):
    """A participant supplied with the import. Email is optional; one is generated when absent."""

    name: str = Field(min_length=1, max_length=120)
    email: str | None = Field(default=None, max_length=255)

    @field_validator("name")
    @classmethod
    def name_not_blank(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("must not be blank")
        return cleaned

    @field_validator("email")
    @classmethod
    def valid_email(cls, value: str | None) -> str | None:
        if value is None or not value.strip():
            return None
        cleaned = value.strip().lower()
        if not EMAIL_PATTERN.match(cleaned):
            raise ValueError("must be a valid email address")
        return cleaned


class TranscriptPreviewIn(APIModel):
    format: ImportFormatIn = "auto"
    content: str = Field(min_length=1, max_length=MAX_CONTENT_CHARS)
    duration_minutes: int | None = Field(default=None, ge=1, le=1440)


class TranscriptImportIn(APIModel):
    title: str = Field(min_length=1, max_length=255)
    starts_at: datetime
    duration_minutes: int | None = Field(default=None, ge=1, le=1440)
    participants: list[ImportParticipantIn] = Field(default_factory=list, max_length=50)
    format: ImportFormatIn = "auto"
    content: str = Field(min_length=1, max_length=MAX_CONTENT_CHARS)

    @field_validator("title")
    @classmethod
    def title_not_blank(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("must not be blank")
        return cleaned


class PreviewSegmentOut(APIModel):
    speaker: str
    text: str
    start_seconds: int
    end_seconds: int
    estimated: bool
    line: int


class TranscriptPreviewOut(APIModel):
    format: str
    timing: Literal["actual", "estimated", "mixed"]
    title: str | None = None
    segment_count: int
    speakers: list[str]
    duration_seconds: int
    warnings: list[str]
    segments: list[PreviewSegmentOut]


class ImportSummaryOut(APIModel):
    segment_count: int
    speaker_count: int
    timing: Literal["actual", "estimated", "mixed"]
    participants_created: int
    participants_reused: int
    warnings: list[str]


class TranscriptImportOut(APIModel):
    meeting: MeetingOut
    import_summary: ImportSummaryOut


class RecordingUploadOut(APIModel):
    """Combined recording upload; summary is present only when a transcript was supplied."""

    meeting: MeetingOut
    import_summary: ImportSummaryOut | None = None
