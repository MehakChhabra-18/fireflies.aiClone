"""Notebook notes and tags.

Notes belong to the default user and may optionally reference a meeting and a
source transcript segment/timestamp. Tags are normalized per user through the
`note_tags` association table.
"""

from datetime import datetime
from uuid import uuid4

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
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

note_tags = Table(
    "note_tags",
    Base.metadata,
    Column(
        "note_id",
        String(36),
        ForeignKey("notes.id", ondelete="CASCADE"),
        primary_key=True,
    ),
    Column(
        "tag_id",
        String(36),
        ForeignKey("tags.id", ondelete="CASCADE"),
        primary_key=True,
    ),
    Index("ix_note_tags_tag_id", "tag_id"),
)


class Note(Base):
    __tablename__ = "notes"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid4())
    )
    user_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    # Deleting a meeting unlinks the note rather than deleting the note.
    meeting_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("meetings.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    # Sanitized rich-text HTML.
    content: Mapped[str] = mapped_column(Text, nullable=False, default="")
    # personal | meeting (derived from the meeting link on the backend)
    category: Mapped[str] = mapped_column(String(20), nullable=False, default="personal")
    is_pinned: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default="0"
    )
    # manual | meeting | transcript | summary
    source: Mapped[str] = mapped_column(String(20), nullable=False, default="manual")
    source_segment_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("transcript_segments.id", ondelete="SET NULL"),
        nullable=True,
    )
    source_start_seconds: Mapped[int | None] = mapped_column(Integer, nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=utcnow, onupdate=utcnow, nullable=False
    )

    user: Mapped["User"] = relationship(  # noqa: F821
        back_populates="notes", passive_deletes=True
    )
    meeting: Mapped["Meeting | None"] = relationship(  # noqa: F821
        back_populates="notes", passive_deletes=True, lazy="selectin"
    )
    source_segment: Mapped["TranscriptSegment | None"] = relationship(  # noqa: F821
        lazy="selectin"
    )
    tags: Mapped[list["Tag"]] = relationship(
        secondary=note_tags,
        back_populates="notes",
        lazy="selectin",
        order_by="Tag.name",
    )

    __table_args__ = (
        Index("ix_notes_user_updated", "user_id", "updated_at"),
        Index("ix_notes_user_pinned", "user_id", "is_pinned"),
        Index("ix_notes_user_category", "user_id", "category"),
    )

    def __repr__(self) -> str:
        return f"<Note {self.title!r}>"


class Tag(Base):
    __tablename__ = "tags"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid4())
    )
    user_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(40), nullable=False)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, nullable=False)

    user: Mapped["User"] = relationship(  # noqa: F821
        back_populates="tags", passive_deletes=True
    )
    notes: Mapped[list[Note]] = relationship(
        secondary=note_tags,
        back_populates="tags",
        passive_deletes=True,
    )

    __table_args__ = (
        UniqueConstraint("user_id", "name", name="uq_tag_user_name"),
        Index("ix_tags_user_name", "user_id", "name"),
    )

    def __repr__(self) -> str:
        return f"<Tag {self.name!r}>"
