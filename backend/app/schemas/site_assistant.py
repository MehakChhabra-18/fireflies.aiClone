"""Contracts for the public landing-page assistant (site and feature questions)."""

from typing import Literal

from pydantic import Field, field_validator

from app.schemas.meeting import APIModel

MAX_HISTORY_TURNS = 8


class SiteAssistantTurnIn(APIModel):
    """One earlier message, so follow-up questions keep their context."""

    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=4000)


class SiteAssistantRequest(APIModel):
    question: str = Field(min_length=1, max_length=1000)
    history: list[SiteAssistantTurnIn] = Field(default_factory=list, max_length=MAX_HISTORY_TURNS)

    @field_validator("question")
    @classmethod
    def question_not_blank(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("must not be blank")
        return cleaned


class SiteAssistantAnswer(APIModel):
    answer: str
    # e.g. "gemini-3.5-flash", "groq:llama-3.3-70b-versatile" or "local-faq".
    model: str
