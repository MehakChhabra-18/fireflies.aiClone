"""Contracts for the optional Google Drive recording integration."""

from datetime import datetime

from pydantic import Field

from app.schemas.meeting import APIModel, MeetingOut


class GoogleStatus(APIModel):
    configured: bool
    connected: bool
    redirect_uri: str | None = None
    scopes: list[str] = Field(default_factory=list)
    missing: list[str] = Field(default_factory=list)


class GoogleRecording(APIModel):
    id: str
    name: str
    mime_type: str
    size: int | None = None
    modified_time: str | None = None
    web_view_link: str | None = None


class GoogleRecordingList(APIModel):
    recordings: list[GoogleRecording]


class GoogleImportRequest(APIModel):
    file_id: str = Field(min_length=1, max_length=200)
    title: str | None = Field(default=None, max_length=255)
    starts_at: datetime | None = None
    duration_minutes: int | None = Field(default=None, ge=1, le=1440)
    # Optional: Google Meet recordings do not always include a transcript.
    transcript: str | None = Field(default=None, max_length=2_000_000)


class GoogleImportResponse(APIModel):
    meeting: MeetingOut
    transcript_imported: bool
