"""AskFred contracts: the HTTP request/response and the JSON reply expected from Gemini."""

import logging
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, ValidationError, field_validator

from app.schemas.meeting import APIModel

logger = logging.getLogger(__name__)

MAX_HISTORY_TURNS = 8
Basis = Literal["explicit", "inferred", "not_found"]


class AskFredTurnIn(APIModel):
    """One earlier message, sent back so follow-up questions make sense."""

    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=4000)


class AskFredRequest(APIModel):
    question: str = Field(min_length=1, max_length=1000)
    # null means "all meetings"; a UUID scopes the answer to that meeting only.
    meeting_id: str | None = Field(default=None, max_length=36)
    history: list[AskFredTurnIn] = Field(default_factory=list, max_length=MAX_HISTORY_TURNS)

    @field_validator("question")
    @classmethod
    def question_not_blank(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("must not be blank")
        return cleaned

    @field_validator("meeting_id")
    @classmethod
    def blank_meeting_is_all(cls, value: str | None) -> str | None:
        if value is None or not value.strip():
            return None
        return value.strip()


class AskFredReference(APIModel):
    meeting_id: str
    meeting_title: str
    start_seconds: int | None = None
    end_seconds: int | None = None
    speaker: str | None = None


class AskFredAnswer(APIModel):
    answer: str
    # explicit: stated in the meeting; inferred: reasonable reading, flagged as such; not_found: absent.
    basis: Basis
    scope: Literal["meeting", "all"]
    references: list[AskFredReference]
    model: str


# ---------------------------------------------------------------------------
# Gemini reply (snake_case, validated here before anything reaches the client)
# ---------------------------------------------------------------------------


class GeneratedReference(BaseModel):
    model_config = ConfigDict(extra="ignore")

    meeting: str = Field(pattern=r"^M\d{1,3}$")
    start_seconds: int | None = Field(default=None, ge=0)


class GeneratedAnswer(BaseModel):
    model_config = ConfigDict(extra="ignore")

    answer: str = Field(min_length=1, max_length=4000)
    basis: Basis = "inferred"
    references: list[GeneratedReference] = Field(default_factory=list)

    @field_validator("answer", mode="before")
    @classmethod
    def strip_answer(cls, value: Any) -> Any:
        return value.strip() if isinstance(value, str) else value

    @field_validator("basis", mode="before")
    @classmethod
    def unknown_basis_is_inferred(cls, value: Any) -> Any:
        return value if value in ("explicit", "inferred", "not_found") else "inferred"

    @field_validator("references", mode="before")
    @classmethod
    def keep_valid_references(cls, value: Any) -> list[GeneratedReference]:
        if not isinstance(value, list):
            return []
        valid: list[GeneratedReference] = []
        for item in value:
            try:
                valid.append(GeneratedReference.model_validate(item))
            except ValidationError:
                logger.info("Dropped an AskFred reference that did not validate")
        return valid
