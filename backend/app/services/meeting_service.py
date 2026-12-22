"""Meeting repository / service layer.

All queries and domain rules live here so the route handlers stay thin.
"""

from datetime import date, datetime, time, timedelta
from math import ceil

from sqlalchemy import case, delete, exists, func, or_, select, update
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models import (
    ActionItem,
    Meeting,
    Note,
    Participant,
    Summary,
    Topic,
    TranscriptSegment,
    User,
)
from app.models.meeting import meeting_participants, meeting_topics
from app.schemas.meeting import (
    ActionItemCreate,
    ActionItemListResponse,
    ActionItemOut,
    ActionItemUpdate,
    MeetingCreate,
    MeetingListResponse,
    MeetingOut,
    MeetingUpdate,
    ParticipantInput,
    ParticipantOut,
    SummaryOut,
    TopicListResponse,
    TopicOut,
    TranscriptResponse,
    TranscriptSegmentOut,
)

MIN_PAGE = 1
MAX_LIMIT = 100
DEFAULT_LIMIT = 20


class NotFoundError(Exception):
    """Raised when a requested record does not exist."""


class InvalidInputError(Exception):
    """Raised when a well-formed request breaks a domain rule."""


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


def get_or_create_owner(db: Session) -> User:
    """Return the default signed-in user (authentication arrives later)."""

    email = settings.default_user_email.lower()
    user = db.scalar(select(User).where(User.email == email))
    if user is None:
        user = User(email=email, name=settings.default_user_name)
        db.add(user)
        db.flush()
    return user


def _participant_out(participant: Participant, role: str | None = None) -> ParticipantOut:
    return ParticipantOut(
        id=participant.id,
        name=participant.name,
        email=participant.email,
        title=participant.title,
        role=role,
    )


def _roles_by_meeting(db: Session, meeting_ids: list[str]) -> dict[tuple[str, str], str]:
    """Fetch (meeting, participant) → role for a batch of meetings."""

    if not meeting_ids:
        return {}
    rows = db.execute(
        select(meeting_participants).where(meeting_participants.c.meeting_id.in_(meeting_ids))
    ).all()
    return {(row.meeting_id, row.participant_id): row.role for row in rows}


def processing_stage_for(meeting: Meeting) -> str | None:
    """Human/API-facing stage derived from the persisted pipeline fields."""

    if meeting.transcription_status is None and meeting.summary_status is None:
        return None
    if meeting.status == "failed" or meeting.transcription_status == "failed":
        return "failed"
    if meeting.transcription_status == "pending":
        return "uploaded"
    if meeting.transcription_status == "processing":
        return "processing"
    if meeting.transcription_status == "completed":
        if meeting.summary_status == "pending":
            return "transcribed"
        if meeting.summary_status == "processing":
            return "summarizing"
        if meeting.summary_status == "failed":
            return "failed"
        if meeting.summary_status == "completed":
            return "completed"
        return "transcribed"
    return None


def _meeting_out(db: Session, meeting: Meeting, roles: dict[tuple[str, str], str]) -> MeetingOut:
    return MeetingOut(
        id=meeting.id,
        owner_id=meeting.owner_id,
        title=meeting.title,
        description=meeting.description,
        starts_at=meeting.starts_at,
        duration_minutes=meeting.duration_minutes,
        status=meeting.status,
        participant_count=len(meeting.participants),
        participants=[
            _participant_out(p, roles.get((meeting.id, p.id))) for p in meeting.participants
        ],
        topics=[topic.name for topic in meeting.topics],
        has_audio=bool(meeting.audio_filename),
        audio_original_name=meeting.audio_original_name,
        audio_content_type=meeting.audio_content_type,
        audio_size_bytes=meeting.audio_size_bytes,
        audio_updated_at=meeting.audio_updated_at,
        audio_duration_seconds=meeting.audio_duration_seconds,
        transcription_status=meeting.transcription_status,
        transcription_provider=meeting.transcription_provider,
        transcription_language=meeting.transcription_language,
        transcription_error=meeting.transcription_error,
        summary_status=meeting.summary_status,
        summary_error=meeting.summary_error,
        processing_error_stage=meeting.processing_error_stage,
        processing_stage=processing_stage_for(meeting),  # type: ignore[arg-type]
        processing_attempts=meeting.processing_attempts or 0,
        processing_started_at=meeting.processing_started_at,
        processing_completed_at=meeting.processing_completed_at,
        created_at=meeting.created_at,
        updated_at=meeting.updated_at,
    )


def _find_meeting(db: Session, meeting_id: str) -> Meeting:
    meeting = db.get(Meeting, meeting_id)
    if meeting is None:
        raise NotFoundError("Meeting not found")
    return meeting


def _resolve_participants(db: Session, inputs: list[ParticipantInput]) -> list[tuple[Participant, str | None]]:
    """Match participants by email, creating any that are new."""

    resolved: list[tuple[Participant, str | None]] = []
    for item in inputs:
        participant = db.scalar(
            select(Participant).where(Participant.email == item.email.lower())
        )
        if participant is None:
            participant = Participant(
                name=item.name, email=item.email.lower(), title=item.title
            )
            db.add(participant)
            db.flush()
        elif item.title and not participant.title:
            participant.title = item.title
        resolved.append((participant, item.role))
    return resolved


def _resolve_topics(db: Session, names: list[str]) -> list[Topic]:
    topics: list[Topic] = []
    for name in names:
        topic = db.scalar(select(Topic).where(Topic.name == name))
        if topic is None:
            topic = Topic(name=name)
            db.add(topic)
            db.flush()
        topics.append(topic)
    return topics


def _assign_roles(db: Session, meeting: Meeting, roles: dict[str, str | None]) -> None:
    """Persist the per-meeting role after the association rows are written."""

    if not roles:
        return
    rows = db.execute(
        select(meeting_participants).where(meeting_participants.c.meeting_id == meeting.id)
    ).all()
    for row in rows:
        role = roles.get(row.participant_id)
        if role and role != row.role:
            db.execute(
                meeting_participants.update()
                .where(
                    meeting_participants.c.meeting_id == meeting.id,
                    meeting_participants.c.participant_id == row.participant_id,
                )
                .values(role=role)
            )


# ---------------------------------------------------------------------------
# Queries
# ---------------------------------------------------------------------------


def list_meetings(
    db: Session,
    *,
    search: str | None = None,
    participant: str | None = None,
    topic: str | None = None,
    start_date: date | None = None,
    end_date: date | None = None,
    sort: str = "newest",
    page: int = 1,
    limit: int = DEFAULT_LIMIT,
) -> MeetingListResponse:
    owner = get_or_create_owner(db)

    filters = [Meeting.owner_id == owner.id]

    if search and search.strip():
        filters.append(Meeting.title.ilike(f"%{search.strip()}%"))

    if participant and participant.strip():
        needle = f"%{participant.strip()}%"
        filters.append(
            exists().where(
                meeting_participants.c.meeting_id == Meeting.id,
                meeting_participants.c.participant_id == Participant.id,
                or_(
                    Participant.name.ilike(needle),
                    Participant.email.ilike(needle),
                ),
            )
        )

    if topic and topic.strip():
        filters.append(
            exists().where(
                meeting_topics.c.meeting_id == Meeting.id,
                meeting_topics.c.topic_id == Topic.id,
                func.lower(Topic.name) == topic.strip().lower(),
            )
        )

    if start_date:
        filters.append(Meeting.starts_at >= datetime.combine(start_date, time.min))
    if end_date:
        filters.append(
            Meeting.starts_at < datetime.combine(end_date + timedelta(days=1), time.min)
        )

    base = select(Meeting).where(*filters)
    total = db.scalar(select(func.count()).select_from(base.subquery())) or 0

    order = (
        Meeting.starts_at.desc() if sort != "oldest" else Meeting.starts_at.asc()
    )
    offset = (max(page, MIN_PAGE) - 1) * limit
    meetings = (
        db.scalars(base.order_by(order, Meeting.id).offset(offset).limit(limit)).unique().all()
    )

    roles = _roles_by_meeting(db, [meeting.id for meeting in meetings])
    return MeetingListResponse(
        items=[_meeting_out(db, meeting, roles) for meeting in meetings],
        total=total,
        page=max(page, MIN_PAGE),
        limit=limit,
        pages=ceil(total / limit) if total else 0,
    )


def get_meeting(db: Session, meeting_id: str) -> MeetingOut:
    meeting = _find_meeting(db, meeting_id)
    roles = _roles_by_meeting(db, [meeting.id])
    return _meeting_out(db, meeting, roles)


def create_meeting(db: Session, payload: MeetingCreate) -> MeetingOut:
    owner = get_or_create_owner(db)

    meeting = Meeting(
        owner_id=owner.id,
        title=payload.title,
        description=payload.description,
        starts_at=payload.starts_at,
        duration_minutes=payload.duration_minutes,
        status="processed",
    )
    db.add(meeting)
    db.flush()

    resolved = _resolve_participants(db, payload.participants)
    meeting.participants = [participant for participant, _ in resolved]
    meeting.topics = _resolve_topics(db, payload.topics)
    db.flush()

    _assign_roles(db, meeting, {p.id: role for p, role in resolved})
    db.commit()
    db.refresh(meeting)

    roles = _roles_by_meeting(db, [meeting.id])
    return _meeting_out(db, meeting, roles)


def update_meeting(db: Session, meeting_id: str, payload: MeetingUpdate) -> MeetingOut:
    meeting = _find_meeting(db, meeting_id)
    changes = payload.model_dump(exclude_unset=True)

    if "title" in changes and changes["title"] is not None:
        meeting.title = changes["title"]
    if "description" in changes:
        meeting.description = changes["description"]
    if "starts_at" in changes and changes["starts_at"] is not None:
        meeting.starts_at = changes["starts_at"]
    if "duration_minutes" in changes and changes["duration_minutes"] is not None:
        meeting.duration_minutes = changes["duration_minutes"]

    if payload.participants is not None:
        resolved = _resolve_participants(db, payload.participants)
        meeting.participants = [participant for participant, _ in resolved]
        db.flush()
        _assign_roles(db, meeting, {p.id: role for p, role in resolved})

    if payload.topics is not None:
        meeting.topics = _resolve_topics(db, payload.topics)

    db.commit()
    db.refresh(meeting)

    roles = _roles_by_meeting(db, [meeting.id])
    return _meeting_out(db, meeting, roles)


def delete_meeting(db: Session, meeting_id: str) -> None:
    meeting = _find_meeting(db, meeting_id)
    audio_filename = meeting.audio_filename
    # Notes survive a meeting deletion; detach them and make their category/source
    # consistent before the FK sets meeting_id to NULL.
    db.execute(
        update(Note)
        .where(Note.meeting_id == meeting.id)
        .values(
            meeting_id=None,
            category="personal",
            source_segment_id=None,
            source_start_seconds=None,
            source=case(
                (Note.source.in_(("meeting", "transcript")), "manual"),
                else_=Note.source,
            ),
        )
    )
    # ORM cascade + ON DELETE CASCADE at the database level remove the
    # transcript segments, summary, action items and association rows.
    db.execute(delete(Meeting).where(Meeting.id == meeting.id))
    # Topics are a shared vocabulary, but one left with no meeting is garbage
    # rather than reusable vocabulary; drop those so deleted test imports do not
    # accumulate rows in `topics`.
    db.execute(
        delete(Topic).where(
            ~exists().where(meeting_topics.c.topic_id == Topic.id)
        )
    )
    # Same for participants: a person referenced by no meeting, segment or task
    # is unreachable, so sweeping them keeps the directory at the seeded people.
    db.execute(
        delete(Participant).where(
            ~exists().where(meeting_participants.c.participant_id == Participant.id),
            ~exists().where(TranscriptSegment.participant_id == Participant.id),
            ~exists().where(ActionItem.assignee_id == Participant.id),
        )
    )
    db.commit()
    if audio_filename:
        # Imported lazily to avoid a module cycle at import time.
        from app.services.audio_service import _safe_path

        _safe_path(audio_filename).unlink(missing_ok=True)


def list_participants(db: Session) -> list[ParticipantOut]:
    owner = get_or_create_owner(db)
    rows = (
        db.scalars(
            select(Participant)
            .join(meeting_participants, meeting_participants.c.participant_id == Participant.id)
            .join(Meeting, Meeting.id == meeting_participants.c.meeting_id)
            .where(Meeting.owner_id == owner.id)
            .group_by(Participant.id)
            .order_by(Participant.name.asc())
        )
        .unique()
        .all()
    )
    return [_participant_out(row) for row in rows]


# ---------------------------------------------------------------------------
# Related resources
# ---------------------------------------------------------------------------


def get_summary(db: Session, meeting_id: str) -> SummaryOut:
    _find_meeting(db, meeting_id)
    summary = db.scalar(select(Summary).where(Summary.meeting_id == meeting_id))
    if summary is None:
        raise NotFoundError("No summary exists for this meeting")
    return SummaryOut.model_validate(summary)


def get_transcript(db: Session, meeting_id: str) -> TranscriptResponse:
    meeting = _find_meeting(db, meeting_id)
    segments = (
        db.scalars(
            select(TranscriptSegment)
            .where(TranscriptSegment.meeting_id == meeting_id)
            .order_by(TranscriptSegment.sequence.asc())
        )
        .unique()
        .all()
    )
    return TranscriptResponse(
        meeting_id=meeting.id,
        meeting_title=meeting.title,
        total=len(segments),
        segments=[TranscriptSegmentOut.model_validate(segment) for segment in segments],
    )


def list_action_items(db: Session, meeting_id: str) -> ActionItemListResponse:
    _find_meeting(db, meeting_id)
    items = (
        db.scalars(
            select(ActionItem)
            .where(ActionItem.meeting_id == meeting_id)
            .order_by(ActionItem.position.asc())
        )
        .unique()
        .all()
    )
    return ActionItemListResponse(
        meeting_id=meeting_id,
        total=len(items),
        items=[ActionItemOut.model_validate(item) for item in items],
    )


def list_topics(db: Session, meeting_id: str) -> TopicListResponse:
    _find_meeting(db, meeting_id)
    rows = db.execute(
        select(
            Topic.id,
            Topic.name,
            meeting_topics.c.description,
            meeting_topics.c.start_seconds,
            meeting_topics.c.end_seconds,
        )
        .join(meeting_topics, meeting_topics.c.topic_id == Topic.id)
        .where(meeting_topics.c.meeting_id == meeting_id)
        .order_by(
            meeting_topics.c.start_seconds.is_(None),
            meeting_topics.c.start_seconds.asc(),
            Topic.name.asc(),
        )
    ).all()
    items = [
        TopicOut(
            id=row.id,
            name=row.name,
            description=row.description,
            start_seconds=row.start_seconds,
            end_seconds=row.end_seconds,
        )
        for row in rows
    ]
    return TopicListResponse(meeting_id=meeting_id, total=len(items), items=items)


def _ensure_assignee_in_meeting(db: Session, meeting_id: str, assignee_id: str | None) -> None:
    if assignee_id is None:
        return
    is_participant = db.scalar(
        select(
            exists().where(
                meeting_participants.c.meeting_id == meeting_id,
                meeting_participants.c.participant_id == assignee_id,
            )
        )
    )
    if not is_participant:
        raise InvalidInputError("Assignee must be a participant in this meeting")


def create_action_item(db: Session, meeting_id: str, payload: ActionItemCreate) -> ActionItemOut:
    _find_meeting(db, meeting_id)
    _ensure_assignee_in_meeting(db, meeting_id, payload.assignee_id)

    next_position = (
        db.scalar(
            select(func.coalesce(func.max(ActionItem.position), -1)).where(
                ActionItem.meeting_id == meeting_id
            )
        )
        or -1
    ) + 1
    item = ActionItem(
        meeting_id=meeting_id,
        title=payload.title,
        description=payload.description,
        assignee_id=payload.assignee_id,
        due_date=payload.due_date,
        status=payload.status,
        position=next_position,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return ActionItemOut.model_validate(item)


def update_action_item(db: Session, item_id: str, payload: ActionItemUpdate) -> ActionItemOut:
    item = db.get(ActionItem, item_id)
    if item is None:
        raise NotFoundError("Action item not found")

    changes = payload.model_dump(exclude_unset=True)
    if "title" in changes and changes["title"] is None:
        raise InvalidInputError("Title cannot be cleared")
    if "assignee_id" in changes:
        _ensure_assignee_in_meeting(db, item.meeting_id, changes["assignee_id"])

    for field, value in changes.items():
        setattr(item, field, value)

    db.commit()
    db.refresh(item)
    return ActionItemOut.model_validate(item)


def delete_action_item(db: Session, item_id: str) -> None:
    item = db.get(ActionItem, item_id)
    if item is None:
        raise NotFoundError("Action item not found")
    db.delete(item)
    db.commit()
