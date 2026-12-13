"""Notebook note/tag persistence, ownership, linking and sanitization."""

import re
from math import ceil

import bleach
from sqlalchemy import exists, func, or_, select
from sqlalchemy.orm import Session

from app.models import Meeting, Note, Tag, TranscriptSegment, User
from app.models.note import note_tags
from app.schemas.note import (
    NoteCreate,
    NoteListResponse,
    NoteOut,
    NoteUpdate,
    TagListResponse,
    TagOut,
)
from app.services.meeting_service import InvalidInputError, NotFoundError, get_or_create_owner

MAX_LIMIT = 100
DEFAULT_LIMIT = 20

ALLOWED_TAGS = [
    "h1",
    "h2",
    "h3",
    "p",
    "br",
    "strong",
    "b",
    "em",
    "i",
    "u",
    "ul",
    "ol",
    "li",
    "a",
    "blockquote",
    "code",
    "pre",
    "hr",
    "div",
    "span",
]
ALLOWED_ATTRIBUTES = {
    "a": ["href", "title"],
    "span": ["class"],
    "ul": ["data-type"],
    "li": ["data-checked"],
}
_TAG_WHITESPACE = re.compile(r"\s+")


def sanitize_html(content: str) -> str:
    """Allow only the editor's simple formatting tags and safe link protocols."""

    if not content:
        return ""
    return bleach.clean(
        content,
        tags=ALLOWED_TAGS,
        attributes=ALLOWED_ATTRIBUTES,
        protocols=["http", "https", "mailto"],
        strip=True,
        strip_comments=True,
    )


def _find_meeting(db: Session, meeting_id: str, user: User) -> Meeting:
    meeting = db.scalar(
        select(Meeting).where(Meeting.id == meeting_id, Meeting.owner_id == user.id)
    )
    if meeting is None:
        raise NotFoundError("Meeting not found")
    return meeting


def _find_segment(db: Session, segment_id: str, meeting_id: str) -> TranscriptSegment:
    segment = db.get(TranscriptSegment, segment_id)
    if segment is None or segment.meeting_id != meeting_id:
        raise NotFoundError("Transcript segment not found for this meeting")
    return segment


def _find_note(db: Session, note_id: str, user: User) -> Note:
    note = db.scalar(select(Note).where(Note.id == note_id, Note.user_id == user.id))
    if note is None:
        raise NotFoundError("Note not found")
    return note


def _clean_tag_name(name: str) -> str:
    cleaned = _TAG_WHITESPACE.sub(" ", name.strip().lower())
    return cleaned[:40]


def _resolve_tags(db: Session, user: User, names: list[str]) -> list[Tag]:
    resolved: list[Tag] = []
    seen: set[str] = set()
    for raw in names:
        name = _clean_tag_name(raw)
        if not name or name in seen:
            continue
        seen.add(name)
        tag = db.scalar(select(Tag).where(Tag.user_id == user.id, Tag.name == name))
        if tag is None:
            tag = Tag(user_id=user.id, name=name)
            db.add(tag)
            db.flush()
        resolved.append(tag)
    return resolved


def _note_out(note: Note) -> NoteOut:
    return NoteOut.model_validate(note)


def list_notes(
    db: Session,
    *,
    query: str | None = None,
    category: str | None = None,
    pinned: bool | None = None,
    tag: str | None = None,
    meeting_id: str | None = None,
    sort: str = "updated",
    page: int = 1,
    limit: int = DEFAULT_LIMIT,
) -> NoteListResponse:
    owner = get_or_create_owner(db)
    filters = [Note.user_id == owner.id]

    if query and query.strip():
        needle = f"%{query.strip()}%"
        filters.append(or_(Note.title.ilike(needle), Note.content.ilike(needle)))
    if category:
        filters.append(Note.category == category)
    if meeting_id:
        filters.append(Note.meeting_id == meeting_id)
    if pinned is not None:
        filters.append(Note.is_pinned.is_(pinned))
    if tag and tag.strip():
        tag_name = _clean_tag_name(tag)
        filters.append(
            exists().where(
                note_tags.c.note_id == Note.id,
                note_tags.c.tag_id == Tag.id,
                Tag.user_id == owner.id,
                Tag.name == tag_name,
            )
        )

    base = select(Note).where(*filters)
    total = db.scalar(select(func.count()).select_from(base.subquery())) or 0
    order = {
        "created": Note.created_at.desc(),
        "title": func.lower(Note.title).asc(),
        "updated": Note.updated_at.desc(),
    }.get(sort, Note.updated_at.desc())
    offset = (max(page, 1) - 1) * limit
    notes = (
        db.scalars(
            base.order_by(Note.is_pinned.desc(), order, Note.id)
            .offset(offset)
            .limit(limit)
        )
        .unique()
        .all()
    )
    return NoteListResponse(
        items=[_note_out(note) for note in notes],
        total=total,
        page=max(page, 1),
        limit=limit,
        pages=ceil(total / limit) if total else 0,
    )


def get_note(db: Session, note_id: str) -> NoteOut:
    return _note_out(_find_note(db, note_id, get_or_create_owner(db)))


def _apply_meeting(
    db: Session,
    note: Note,
    user: User,
    meeting_id: str | None,
    source: str | None,
    source_segment_id: str | None,
    source_start_seconds: int | None,
) -> None:
    if meeting_id is None:
        note.meeting_id = None
        note.category = "personal"
        note.source_segment_id = None
        note.source_start_seconds = None
        if source is not None:
            note.source = source
        elif note.source in ("meeting", "transcript"):
            note.source = "manual"
        return

    _find_meeting(db, meeting_id, user)
    note.meeting_id = meeting_id
    note.category = "meeting"
    note.source = source or ("meeting" if note.source == "manual" else note.source)
    if source_segment_id:
        segment = _find_segment(db, source_segment_id, meeting_id)
        note.source_segment_id = source_segment_id
        note.source_start_seconds = (
            source_start_seconds if source_start_seconds is not None else segment.start_seconds
        )
    else:
        note.source_segment_id = None
        note.source_start_seconds = source_start_seconds


def create_note(db: Session, payload: NoteCreate) -> NoteOut:
    owner = get_or_create_owner(db)
    if payload.source_segment_id and not payload.meeting_id:
        raise InvalidInputError("A transcript segment requires a linked meeting")

    note = Note(
        user_id=owner.id,
        title=payload.title,
        content=sanitize_html(payload.content),
        is_pinned=payload.is_pinned,
        category="personal",
        source=payload.source,
        source_start_seconds=payload.source_start_seconds,
    )
    if payload.meeting_id:
        _apply_meeting(
            db,
            note,
            owner,
            payload.meeting_id,
            payload.source,
            payload.source_segment_id,
            payload.source_start_seconds,
        )
    note.tags = _resolve_tags(db, owner, payload.tags)
    db.add(note)
    db.commit()
    db.refresh(note)
    return _note_out(note)


def update_note(db: Session, note_id: str, payload: NoteUpdate) -> NoteOut:
    owner = get_or_create_owner(db)
    note = _find_note(db, note_id, owner)
    changes = payload.model_dump(exclude_unset=True)

    if "title" in changes and changes["title"] is not None:
        note.title = changes["title"]
    if "content" in changes and changes["content"] is not None:
        note.content = sanitize_html(changes["content"])
    if "is_pinned" in changes and changes["is_pinned"] is not None:
        note.is_pinned = bool(changes["is_pinned"])

    if "meeting_id" in changes:
        new_meeting = changes["meeting_id"]
        same_meeting = new_meeting == note.meeting_id
        segment_id = (
            changes.get("source_segment_id")
            if "source_segment_id" in changes
            else (note.source_segment_id if same_meeting else None)
        )
        start_seconds = (
            changes.get("source_start_seconds")
            if "source_start_seconds" in changes
            else (note.source_start_seconds if same_meeting else None)
        )
        _apply_meeting(
            db,
            note,
            owner,
            new_meeting,
            changes.get("source"),
            segment_id,
            start_seconds,
        )
    else:
        if "source" in changes and changes["source"] is not None:
            note.source = changes["source"]
        if "source_segment_id" in changes:
            if changes["source_segment_id"] is None:
                note.source_segment_id = None
                if "source_start_seconds" not in changes:
                    note.source_start_seconds = None
            else:
                if not note.meeting_id:
                    raise InvalidInputError("A transcript segment requires a linked meeting")
                segment = _find_segment(db, changes["source_segment_id"], note.meeting_id)
                note.source_segment_id = segment.id
                note.source_start_seconds = segment.start_seconds
        if "source_start_seconds" in changes:
            note.source_start_seconds = changes["source_start_seconds"]

    if "tags" in changes and changes["tags"] is not None:
        note.tags = _resolve_tags(db, owner, changes["tags"])

    db.commit()
    db.refresh(note)
    return _note_out(note)


def delete_note(db: Session, note_id: str) -> None:
    owner = get_or_create_owner(db)
    note = _find_note(db, note_id, owner)
    db.delete(note)
    db.commit()


def list_tags(db: Session) -> TagListResponse:
    owner = get_or_create_owner(db)
    rows = db.execute(
        select(Tag.id, Tag.name, func.count(note_tags.c.note_id))
        .outerjoin(note_tags, note_tags.c.tag_id == Tag.id)
        .where(Tag.user_id == owner.id)
        .group_by(Tag.id, Tag.name)
        .order_by(func.lower(Tag.name))
    ).all()
    items = [TagOut(id=row[0], name=row[1], note_count=row[2]) for row in rows]
    return TagListResponse(items=items, total=len(items))


def create_tag(db: Session, name: str) -> TagOut:
    owner = get_or_create_owner(db)
    cleaned = _clean_tag_name(name)
    if not cleaned:
        raise InvalidInputError("Tag name must not be blank")
    tag = db.scalar(select(Tag).where(Tag.user_id == owner.id, Tag.name == cleaned))
    if tag is None:
        tag = Tag(user_id=owner.id, name=cleaned)
        db.add(tag)
        db.commit()
        db.refresh(tag)
    count = db.scalar(
        select(func.count()).select_from(note_tags).where(note_tags.c.tag_id == tag.id)
    ) or 0
    return TagOut(id=tag.id, name=tag.name, note_count=count)


def delete_tag(db: Session, tag_id: str) -> None:
    owner = get_or_create_owner(db)
    tag = db.scalar(select(Tag).where(Tag.id == tag_id, Tag.user_id == owner.id))
    if tag is None:
        raise NotFoundError("Tag not found")
    # Association rows cascade at the database level; notes remain.
    db.delete(tag)
    db.commit()


__all__ = [
    "create_note",
    "create_tag",
    "delete_note",
    "delete_tag",
    "get_note",
    "list_notes",
    "list_tags",
    "sanitize_html",
    "update_note",
]
