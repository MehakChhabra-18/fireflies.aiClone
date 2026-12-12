"""Contracts for transcript highlights and comments."""

from datetime import datetime

from pydantic import Field, field_validator, model_validator

from app.schemas.meeting import APIModel

MAX_COMMENT_CHARS = 2000


def _clean_comment(value: str | None) -> str | None:
    if value is None:
        return None
    cleaned = value.strip()
    return cleaned or None


class AnnotationCreate(APIModel):
    """Create or upsert the annotation for one transcript segment.

    `isHighlighted` defaults to true, so a plain highlight can omit the comment.
    """

    segment_id: str = Field(min_length=1, max_length=36)
    is_highlighted: bool = True
    comment: str | None = Field(default=None, max_length=MAX_COMMENT_CHARS)

    @field_validator("comment")
    @classmethod
    def clean_comment(cls, value: str | None) -> str | None:
        return _clean_comment(value)

    @model_validator(mode="after")
    def needs_content(self) -> "AnnotationCreate":
        if not self.is_highlighted and self.comment is None:
            raise ValueError("Add a comment or keep the highlight enabled")
        return self


class AnnotationUpdate(APIModel):
    """Partial update. Omitting a field leaves it unchanged; `comment: null` clears it."""

    is_highlighted: bool | None = None
    comment: str | None = Field(default=None, max_length=MAX_COMMENT_CHARS)

    @field_validator("comment")
    @classmethod
    def clean_comment(cls, value: str | None) -> str | None:
        return _clean_comment(value)


class AnnotationSegmentOut(APIModel):
    """The transcript context a client needs to render and navigate an annotation."""

    id: str
    sequence: int
    speaker_name: str
    start_seconds: int
    end_seconds: int
    text: str
    timestamps_estimated: bool = False


class AnnotationOut(APIModel):
    id: str
    meeting_id: str
    segment_id: str
    user_id: str
    is_highlighted: bool
    comment: str | None = None
    segment: AnnotationSegmentOut
    created_at: datetime
    updated_at: datetime


class AnnotationListResponse(APIModel):
    meeting_id: str
    total: int
    items: list[AnnotationOut]
