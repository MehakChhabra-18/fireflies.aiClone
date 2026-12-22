"""Core meeting entities and their association tables.

Layout note: the meetings domain lives in one module so the many-to-many
association tables can reference both sides without import cycles.
"""

from datetime import date, datetime
from uuid import uuid4

from sqlalchemy import (
    Boolean,
    Column,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Table,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.session import Base
from app.models.types import utcnow

# ---------------------------------------------------------------------------
# Association tables
# ---------------------------------------------------------------------------

meeting_participants = Table(
    "meeting_participants",
    Base.metadata,
    Column(
        "meeting_id",
        String(36),
        ForeignKey("meetings.id", ondelete="CASCADE"),
        primary_key=True,
    ),
    Column(
        "participant_id",
        String(36),
        ForeignKey("participants.id", ondelete="CASCADE"),
        primary_key=True,
    ),
    Column("role", String(40), nullable=True, comment="e.g. host, presenter, attendee"),
    Index("ix_meeting_participants_participant_id", "participant_id"),
)

meeting_topics = Table(
    "meeting_topics",
    Base.metadata,
    Column(
        "meeting_id",
        String(36),
        ForeignKey("meetings.id", ondelete="CASCADE"),
        primary_key=True,
    ),
    Column(
        "topic_id",
        String(36),
        ForeignKey("topics.id", ondelete="CASCADE"),
        primary_key=True,
    ),
    # Chapter data is meeting-specific, so it lives on the link, not on Topic.
    Column("description", Text, nullable=True),
    Column("start_seconds", Integer, nullable=True),
    Column("end_seconds", Integer, nullable=True),
    Index("ix_meeting_topics_topic_id", "topic_id"),
)


# ---------------------------------------------------------------------------
# Entities
# ---------------------------------------------------------------------------


class Participant(Base):
    """A person who can attend any number of meetings."""

    __tablename__ = "participants"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid4())
    )
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    title: Mapped[str | None] = mapped_column(String(120), nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=utcnow, onupdate=utcnow, nullable=False
    )

    meetings: Mapped[list["Meeting"]] = relationship(
        secondary=meeting_participants,
        back_populates="participants",
        passive_deletes=True,
    )

    def __repr__(self) -> str:
        return f"<Participant {self.email}>"


class Meeting(Base):
    __tablename__ = "meetings"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid4())
    )
    owner_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    title: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    starts_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, index=True)
    duration_minutes: Mapped[int] = mapped_column(Integer, nullable=False, default=30)
    # processing pipeline status: processing | processed | failed
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="processed")

    # Uploaded recording metadata. The bytes live on disk under a generated
    # filename; only that name (never an absolute path) is stored here.
    audio_filename: Mapped[str | None] = mapped_column(String(120), nullable=True)
    audio_original_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    audio_content_type: Mapped[str | None] = mapped_column(String(80), nullable=True)
    audio_size_bytes: Mapped[int | None] = mapped_column(Integer, nullable=True)
    audio_updated_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    audio_duration_seconds: Mapped[float | None] = mapped_column(Float, nullable=True)

    # Background transcription → summary pipeline state. NULL means the meeting
    # is not part of an automatic audio-processing run (manual creation/import).
    # transcription_status: pending | processing | completed | failed
    transcription_status: Mapped[str | None] = mapped_column(String(20), nullable=True)
    transcription_provider: Mapped[str | None] = mapped_column(String(80), nullable=True)
    transcription_language: Mapped[str | None] = mapped_column(String(20), nullable=True)
    transcription_error: Mapped[str | None] = mapped_column(Text, nullable=True)
    # summary_status: pending | processing | completed | failed
    summary_status: Mapped[str | None] = mapped_column(String(20), nullable=True)
    summary_error: Mapped[str | None] = mapped_column(Text, nullable=True)
    # transcription | summary when status is failed
    processing_error_stage: Mapped[str | None] = mapped_column(String(20), nullable=True)
    processing_attempts: Mapped[int] = mapped_column(
        Integer, nullable=False, default=0, server_default="0"
    )
    processing_started_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    processing_completed_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=utcnow, onupdate=utcnow, nullable=False
    )

    owner: Mapped["User"] = relationship(  # noqa: F821
        back_populates="meetings",
        passive_deletes=True,
    )
    participants: Mapped[list[Participant]] = relationship(
        secondary=meeting_participants,
        back_populates="meetings",
        lazy="selectin",
        order_by="Participant.name",
    )
    transcript_segments: Mapped[list["TranscriptSegment"]] = relationship(
        back_populates="meeting",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="TranscriptSegment.sequence",
    )
    summary: Mapped["Summary | None"] = relationship(  # noqa: F821
        back_populates="meeting",
        cascade="all, delete-orphan",
        uselist=False,
        passive_deletes=True,
    )
    action_items: Mapped[list["ActionItem"]] = relationship(  # noqa: F821
        back_populates="meeting",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="ActionItem.position",
    )
    topics: Mapped[list["Topic"]] = relationship(  # noqa: F821
        secondary=meeting_topics,
        back_populates="meetings",
        lazy="selectin",
        order_by="Topic.name",
    )
    annotations: Mapped[list["TranscriptAnnotation"]] = relationship(  # noqa: F821
        back_populates="meeting",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    notes: Mapped[list["Note"]] = relationship(  # noqa: F821
        back_populates="meeting",
        passive_deletes=True,
    )

    __table_args__ = (
        Index("ix_meetings_owner_starts_at", "owner_id", "starts_at"),
    )

    def __repr__(self) -> str:
        return f"<Meeting {self.title!r}>"


class TranscriptSegment(Base):
    """One speaker turn inside a meeting transcript."""

    __tablename__ = "transcript_segments"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid4())
    )
    meeting_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("meetings.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    sequence: Mapped[int] = mapped_column(Integer, nullable=False)
    speaker_name: Mapped[str] = mapped_column(String(120), nullable=False)
    # Kept for normalisation; cleared automatically if the person is removed.
    participant_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("participants.id", ondelete="SET NULL"),
        nullable=True,
    )
    start_seconds: Mapped[int] = mapped_column(Integer, nullable=False)
    end_seconds: Mapped[int] = mapped_column(Integer, nullable=False)
    text: Mapped[str] = mapped_column(Text, nullable=False)
    # True when the timestamps were generated (imported text without timing), not measured.
    timestamps_estimated: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default="0"
    )

    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, nullable=False)

    meeting: Mapped[Meeting] = relationship(back_populates="transcript_segments")
    participant: Mapped[Participant | None] = relationship(lazy="selectin")
    annotations: Mapped[list["TranscriptAnnotation"]] = relationship(  # noqa: F821
        back_populates="segment",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )

    __table_args__ = (
        UniqueConstraint("meeting_id", "sequence", name="uq_transcript_segment_sequence"),
        Index("ix_transcript_segments_meeting_start", "meeting_id", "start_seconds"),
    )


class TranscriptAnnotation(Base):
    """A highlight and/or comment attached to one transcript segment.

    One row per segment per user: highlighting a segment and commenting on it
    update the same annotation. `is_highlighted` and `comment` are independent,
    so a comment can remain after its highlight is removed.
    """

    __tablename__ = "transcript_annotations"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid4())
    )
    meeting_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("meetings.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    segment_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("transcript_segments.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    user_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    is_highlighted: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=True, server_default="1"
    )
    comment: Mapped[str | None] = mapped_column(Text, nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=utcnow, onupdate=utcnow, nullable=False
    )

    meeting: Mapped[Meeting] = relationship(back_populates="annotations")
    segment: Mapped[TranscriptSegment] = relationship(
        back_populates="annotations", lazy="selectin"
    )
    user: Mapped["User"] = relationship(  # noqa: F821
        back_populates="annotations", passive_deletes=True
    )

    __table_args__ = (
        UniqueConstraint("segment_id", "user_id", name="uq_annotation_segment_user"),
        Index("ix_transcript_annotations_meeting_user", "meeting_id", "user_id"),
    )


class Summary(Base):
    """Single generated (or human written) summary per meeting."""

    __tablename__ = "summaries"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid4())
    )
    meeting_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("meetings.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True,
    )
    content: Mapped[str] = mapped_column(Text, nullable=False)
    key_points: Mapped[str | None] = mapped_column(Text, nullable=True)
    decisions: Mapped[str | None] = mapped_column(Text, nullable=True)
    next_steps: Mapped[str | None] = mapped_column(Text, nullable=True)
    # Gemini model id for AI-generated summaries; NULL for seeded/human text.
    generated_by: Mapped[str | None] = mapped_column(String(80), nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=utcnow, onupdate=utcnow, nullable=False
    )

    meeting: Mapped[Meeting] = relationship(back_populates="summary")


class ActionItem(Base):
    __tablename__ = "action_items"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid4())
    )
    meeting_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("meetings.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    assignee_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("participants.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    due_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    # open | in_progress | done
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="open", index=True)
    position: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=utcnow, onupdate=utcnow, nullable=False
    )

    meeting: Mapped[Meeting] = relationship(back_populates="action_items")
    assignee: Mapped[Participant | None] = relationship(lazy="selectin")


class Topic(Base):
    """Reusable topic/tag shared across meetings."""

    __tablename__ = "topics"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid4())
    )
    name: Mapped[str] = mapped_column(String(80), unique=True, index=True, nullable=False)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, nullable=False)

    meetings: Mapped[list[Meeting]] = relationship(
        secondary=meeting_topics,
        back_populates="topics",
        passive_deletes=True,
    )

    def __repr__(self) -> str:
        return f"<Topic {self.name!r}>"
