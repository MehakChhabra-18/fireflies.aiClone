"""ORM models package.

Importing this package registers every model on ``Base.metadata`` so
``init_db()`` can create the full schema.
"""

from app.models.google import GoogleCredential
from app.models.meeting import (
    ActionItem,
    Meeting,
    Participant,
    Summary,
    Topic,
    TranscriptAnnotation,
    TranscriptSegment,
    meeting_participants,
    meeting_topics,
)
from app.models.note import Note, Tag, note_tags
from app.models.user import User

__all__ = [
    "ActionItem",
    "GoogleCredential",
    "Meeting",
    "Note",
    "Participant",
    "Summary",
    "Tag",
    "Topic",
    "TranscriptAnnotation",
    "TranscriptSegment",
    "User",
    "meeting_participants",
    "meeting_topics",
    "note_tags",
]
