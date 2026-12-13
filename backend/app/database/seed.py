"""Idempotent demo-library seeder.

Runs from the application lifespan after ``init_db()``. The library is only
seeded when the signed-in user owns no meetings at all, so restarting the
backend never creates duplicates and a user's deletions survive restarts.
"""

from datetime import date
from uuid import NAMESPACE_URL, uuid5

from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.core.config import settings
from app.database.seed_meetings import MEETINGS
from app.database.seed_recordings import seed_sample_recordings
from app.database.seed_transcripts import SEGMENTS
from app.database.seed_types import SeedMeeting
from app.database.session import SessionLocal
from app.models import (
    ActionItem,
    Meeting,
    Participant,
    Summary,
    Topic,
    TranscriptSegment,
    User,
)
from app.models.meeting import meeting_participants

SEED_NAMESPACE = uuid5(NAMESPACE_URL, "https://firefliesclone.app/seed/v1")


def _stable_id(*parts: str) -> str:
    """Deterministic UUID so repeated seeds address the same rows."""

    return str(uuid5(SEED_NAMESPACE, "|".join(parts)))


def seed_database() -> None:
    """Insert the demo meetings once; safe to call on every startup."""

    session = SessionLocal()
    try:
        owner = _owner(session)
        already_seeded = session.scalar(
            select(func.count()).select_from(Meeting).where(Meeting.owner_id == owner.id)
        )
        if not already_seeded:
            for seed in MEETINGS:
                _insert_meeting(session, owner, seed)

        # Always ensure the three original TTS sample recordings exist. The
        # helper is idempotent, so an existing library gains them once and
        # later restarts do not duplicate or overwrite anything.
        seed_sample_recordings(session, owner)

        _backfill_seeded_key_points(session)
        session.commit()
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()


def _backfill_seeded_key_points(session: Session) -> bool:
    """Add key points to seeded summaries created before that column existed.

    Only rows that are still the untouched demo summary are filled, so an AI
    regeneration or a user edit is never overwritten.
    """

    changed = False
    for seed in MEETINGS:
        if not seed.summary or not seed.summary.key_points:
            continue
        # Older demo databases were seeded with different UUIDs, so match by title.
        meeting = session.scalar(select(Meeting).where(Meeting.title == seed.title))
        if meeting is None:
            continue
        summary = session.scalar(select(Summary).where(Summary.meeting_id == meeting.id))
        if summary is None or summary.key_points or summary.generated_by:
            continue
        summary.key_points = seed.summary.key_points
        changed = True
    return changed


def _owner(session: Session) -> User:
    email = settings.default_user_email.lower()
    user = session.scalar(select(User).where(User.email == email))
    if user is None:
        user = User(email=email, name=settings.default_user_name)
        session.add(user)
        session.flush()
    return user


def _insert_meeting(session: Session, owner: User, seed: SeedMeeting) -> None:
    segments = SEGMENTS.get(seed.key)
    if not segments:
        raise RuntimeError(f"No transcript segments defined for {seed.key!r}")

    meeting = Meeting(
        id=_stable_id("meeting", seed.key),
        owner_id=owner.id,
        title=seed.title,
        description=seed.description,
        starts_at=seed.starts_at,
        duration_minutes=seed.duration_minutes,
        status="processed",
    )
    session.add(meeting)
    session.flush()

    participants: dict[str, Participant] = {}
    role_by_participant: dict[str, str] = {}
    for person in seed.participants:
        participant = session.scalar(select(Participant).where(Participant.email == person.email))
        if participant is None:
            participant = Participant(
                id=_stable_id("participant", person.email),
                name=person.name,
                email=person.email,
                title=person.title,
            )
            session.add(participant)
            session.flush()
        meeting.participants.append(participant)
        participants[person.name] = participant
        if person.role:
            role_by_participant[participant.id] = person.role

    # The association rows only exist after a flush, so roles are written after.
    session.flush()
    for participant_id, role in role_by_participant.items():
        session.execute(
            update(meeting_participants)
            .where(
                meeting_participants.c.meeting_id == meeting.id,
                meeting_participants.c.participant_id == participant_id,
            )
            .values(role=role)
        )

    for name in seed.topics:
        topic = session.scalar(select(Topic).where(Topic.name == name))
        if topic is None:
            topic = Topic(id=_stable_id("topic", name), name=name)
            session.add(topic)
            session.flush()
        meeting.topics.append(topic)

    if seed.summary:
        session.add(
            Summary(
                id=_stable_id("summary", seed.key),
                meeting_id=meeting.id,
                content=seed.summary.content,
                key_points=seed.summary.key_points,
                decisions=seed.summary.decisions,
                next_steps=seed.summary.next_steps,
            )
        )

    for index, item in enumerate(seed.action_items):
        assignee = participants.get(item.assignee) if item.assignee else None
        session.add(
            ActionItem(
                id=_stable_id("action", seed.key, str(index), item.title),
                meeting_id=meeting.id,
                title=item.title,
                description=item.description,
                assignee=assignee,
                due_date=date.fromisoformat(item.due) if item.due else None,
                status=item.status,
                position=index,
            )
        )

    for index, segment in enumerate(segments, start=1):
        if segment.end <= segment.start:
            raise RuntimeError(f"{seed.key}: segment {index} has an empty time range")
        if segment.end > seed.duration_minutes * 60:
            raise RuntimeError(f"{seed.key}: segment {index} runs past the meeting duration")
        if index > 1 and segment.start < segments[index - 2].start:
            raise RuntimeError(f"{seed.key}: segment {index} is out of chronological order")
        speaker = participants.get(segment.speaker)
        if speaker is None:
            raise RuntimeError(f"{seed.key}: unknown speaker {segment.speaker!r}")

        session.add(
            TranscriptSegment(
                id=_stable_id("segment", seed.key, str(index)),
                meeting_id=meeting.id,
                sequence=index,
                speaker_name=segment.speaker,
                participant_id=speaker.id,
                start_seconds=segment.start,
                end_seconds=segment.end,
                text=segment.text,
            )
        )

    session.flush()
