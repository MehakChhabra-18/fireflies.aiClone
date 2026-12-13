"""Validation contract for structured output returned by Gemini.

The model is asked for JSON; these models are the gatekeeper. Anything that
does not fit is either repaired to a safe value (for example an unknown
assignee becomes ``None``) or dropped, so malformed model output never reaches
the database.

Every narrative item carries an ``evidence`` quote. The quote is checked
against the transcript after parsing (see ``ai_service.ground_intelligence``),
which is what stops a model from inventing decisions, key points or tasks.
"""

import logging
from datetime import date
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, ValidationError, field_validator, model_validator

logger = logging.getLogger(__name__)


def _clean_text(value: Any) -> Any:
    if isinstance(value, str):
        return " ".join(value.split())
    return value


class GeneratedPoint(BaseModel):
    """A key point, decision or next step with the transcript quote behind it."""

    model_config = ConfigDict(extra="ignore")

    text: str = Field(min_length=1, max_length=500)
    # Verbatim transcript excerpt; verified after parsing.
    evidence: str = Field(default="", max_length=500)

    @field_validator("text", mode="before")
    @classmethod
    def text_stripped(cls, value: Any) -> Any:
        return _clean_text(value)

    @field_validator("evidence", mode="before")
    @classmethod
    def evidence_stripped(cls, value: Any) -> str:
        if not isinstance(value, str):
            return ""
        return " ".join(value.split())[:500]


class GeneratedActionItem(BaseModel):
    model_config = ConfigDict(extra="ignore")

    title: str = Field(min_length=1, max_length=255)
    description: str | None = Field(default=None, max_length=2000)
    # Free-text name as spoken in the meeting; resolved against participants later.
    assignee: str | None = Field(default=None, max_length=120)
    due_date: date | None = None
    # Verbatim transcript excerpt showing the commitment; verified after parsing.
    evidence: str = Field(default="", max_length=500)

    @field_validator("title")
    @classmethod
    def title_not_blank(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("title must not be blank")
        return cleaned

    @field_validator("description", "assignee", mode="before")
    @classmethod
    def blank_to_none(cls, value: Any) -> Any:
        if isinstance(value, str):
            return value.strip() or None
        return None if value is None else value

    @field_validator("evidence", mode="before")
    @classmethod
    def evidence_stripped(cls, value: Any) -> str:
        if not isinstance(value, str):
            return ""
        return " ".join(value.split())[:500]

    @field_validator("due_date", mode="before")
    @classmethod
    def unparseable_due_date_to_none(cls, value: Any) -> Any:
        """Keep the task but drop a deadline the model wrote in an unusable form."""

        if value in (None, ""):
            return None
        if isinstance(value, date):
            return value
        try:
            return date.fromisoformat(str(value).strip())
        except ValueError:
            return None


class GeneratedTopic(BaseModel):
    model_config = ConfigDict(extra="ignore")

    name: str = Field(min_length=1, max_length=80)
    description: str | None = Field(default=None, max_length=500)
    start_seconds: int = Field(ge=0)
    end_seconds: int = Field(ge=0)

    @field_validator("name")
    @classmethod
    def normalise_name(cls, value: str) -> str:
        cleaned = " ".join(value.split()).lower()
        if not cleaned:
            raise ValueError("name must not be blank")
        return cleaned

    @field_validator("description", mode="before")
    @classmethod
    def blank_description_to_none(cls, value: Any) -> Any:
        if isinstance(value, str):
            return value.strip() or None
        return None if value is None else value

    @model_validator(mode="after")
    def end_after_start(self) -> "GeneratedTopic":
        if self.end_seconds <= self.start_seconds:
            raise ValueError("end_seconds must be greater than start_seconds")
        return self


def _keep_valid(model: type[BaseModel], items: Any) -> list[Any]:
    """Validate each entry on its own so one bad item cannot discard the rest."""

    if items is None:
        return []
    if not isinstance(items, list):
        logger.warning("Gemini returned a non-list where a list was expected")
        return []

    valid: list[Any] = []
    for item in items:
        try:
            valid.append(model.model_validate(item))
        except ValidationError as exc:
            logger.warning("Dropped invalid %s from Gemini output: %s", model.__name__, exc.error_count())
    return valid


def _points(items: Any) -> list[GeneratedPoint]:
    """Accept the object contract, and tolerate legacy plain strings.

    A plain string has no evidence, so the grounding pass drops it instead of
    persisting an unverifiable claim.
    """

    if isinstance(items, list):
        items = [{"text": item, "evidence": ""} if isinstance(item, str) else item for item in items]
    return _keep_valid(GeneratedPoint, items)


def _dedupe(points: list[GeneratedPoint]) -> list[GeneratedPoint]:
    seen: set[str] = set()
    unique: list[GeneratedPoint] = []
    for point in points:
        key = " ".join(point.text.casefold().split())
        if key in seen:
            continue
        seen.add(key)
        unique.append(point)
    return unique


class GeneratedMeetingIntelligence(BaseModel):
    """Top-level JSON object requested from Gemini."""

    model_config = ConfigDict(extra="ignore")

    overview: str = Field(min_length=1, max_length=4000)
    key_points: list[GeneratedPoint] = Field(default_factory=list)
    decisions: list[GeneratedPoint] = Field(default_factory=list)
    next_steps: list[GeneratedPoint] = Field(default_factory=list)
    action_items: list[GeneratedActionItem] = Field(default_factory=list)
    topics: list[GeneratedTopic] = Field(default_factory=list)

    @field_validator("overview", mode="before")
    @classmethod
    def overview_stripped(cls, value: Any) -> Any:
        return _clean_text(value)

    @field_validator("key_points", "decisions", "next_steps", mode="before")
    @classmethod
    def clean_point_list(cls, value: Any) -> list[GeneratedPoint]:
        return _dedupe(_points(value))

    @field_validator("action_items", mode="before")
    @classmethod
    def keep_valid_action_items(cls, value: Any) -> list[GeneratedActionItem]:
        return _keep_valid(GeneratedActionItem, value)

    @field_validator("topics", mode="before")
    @classmethod
    def keep_valid_topics(cls, value: Any) -> list[GeneratedTopic]:
        return _keep_valid(GeneratedTopic, value)
