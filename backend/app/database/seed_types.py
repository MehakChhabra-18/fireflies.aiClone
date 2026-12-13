"""Typed shapes for the hand-written demo library.

The seed data is deliberately plain Python (no JSON blobs) so it stays
readable, type-checked and easy to extend.
"""

from dataclasses import dataclass, field
from datetime import datetime


@dataclass(frozen=True)
class SeedParticipant:
    name: str
    email: str
    title: str | None = None
    role: str | None = None


@dataclass(frozen=True)
class SeedSegment:
    """One speaker turn. Offsets are seconds from the meeting start."""

    speaker: str
    start: int
    end: int
    text: str


@dataclass(frozen=True)
class SeedActionItem:
    title: str
    assignee: str | None = None
    due: str | None = None  # YYYY-MM-DD
    status: str = "open"  # open | in_progress | done
    description: str | None = None


@dataclass(frozen=True)
class SeedSummary:
    content: str
    key_points: str | None = None
    decisions: str | None = None
    next_steps: str | None = None


@dataclass(frozen=True)
class SeedMeeting:
    """Metadata for one seeded meeting; transcripts are attached by key."""

    key: str
    title: str
    starts_at: datetime
    duration_minutes: int
    description: str
    participants: list[SeedParticipant] = field(default_factory=list)
    topics: list[str] = field(default_factory=list)
    summary: SeedSummary | None = None
    action_items: list[SeedActionItem] = field(default_factory=list)
