"""ORM models package.

Importing this package registers every model on ``Base.metadata`` so
``init_db()`` can create the full schema.
"""

from app.models.meeting import (
    ActionItem,
    Meeting,
    Participant,
    Summary,
    Topic,
    TranscriptSegment,
    meeting_participants,
    meeting_topics,
)
from app.models.user import User

__all__ = [
    "ActionItem",
    "Meeting",
    "Participant",
    "Summary",
    "Topic",
    "TranscriptSegment",
    "User",
    "meeting_participants",
    "meeting_topics",
]
