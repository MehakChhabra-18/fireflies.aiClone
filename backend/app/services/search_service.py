"""Database-level global search and the topic directory.

Search never loads the whole library into Python: the matching conditions run
as SQL EXISTS subqueries, and only the bounded page of matching meetings is
hydrated.
"""

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.models import Meeting, Participant, Summary, Topic, TranscriptSegment
from app.models.meeting import meeting_participants, meeting_topics
from app.schemas.search import (
    SearchMatchOut,
    SearchResponse,
    SearchResultOut,
    TopicCountOut,
    TopicDirectoryResponse,
)
from app.services.meeting_service import get_or_create_owner


def _snippet(text: str, needle: str, radius: int = 70) -> str:
    lowered = text.lower()
    index = lowered.find(needle.lower())
    if index < 0:
        compact = " ".join(text.split())
        return compact[: radius * 2] + ("…" if len(compact) > radius * 2 else "")
    start = max(0, index - radius)
    end = min(len(text), index + len(needle) + radius)
    prefix = "…" if start > 0 else ""
    suffix = "…" if end < len(text) else ""
    return prefix + " ".join(text[start:end].split()) + suffix


def search_meetings(db: Session, query: str, limit: int = 20) -> SearchResponse:
    needle = query.strip()
    pattern = f"%{needle}%"
    owner = get_or_create_owner(db)

    conditions = [
        Meeting.title.ilike(pattern),
        exists_participant(pattern),
        exists_transcript(pattern),
        exists_summary(pattern),
        exists_topic(pattern),
    ]
    base = select(Meeting).where(Meeting.owner_id == owner.id, or_(*conditions))
    total = db.scalar(select(func.count()).select_from(base.subquery())) or 0
    meetings = (
        db.scalars(base.order_by(Meeting.starts_at.desc(), Meeting.id).limit(limit))
        .unique()
        .all()
    )
    if not meetings:
        return SearchResponse(query=needle, total=0, items=[])

    ids = [meeting.id for meeting in meetings]
    summaries = {
        row.meeting_id: row
        for row in db.scalars(select(Summary).where(Summary.meeting_id.in_(ids)))
    }
    transcript_hits: dict[str, TranscriptSegment] = {}
    rows = db.scalars(
        select(TranscriptSegment)
        .where(TranscriptSegment.meeting_id.in_(ids), TranscriptSegment.text.ilike(pattern))
        .order_by(TranscriptSegment.meeting_id, TranscriptSegment.sequence)
    ).all()
    for segment in rows:
        transcript_hits.setdefault(segment.meeting_id, segment)

    items: list[SearchResultOut] = []
    for meeting in meetings:
        matches: list[SearchMatchOut] = []
        if needle.lower() in meeting.title.lower():
            matches.append(SearchMatchOut(kind="title", label="Meeting title"))

        matched_people = [
            person
            for person in meeting.participants
            if needle.lower() in person.name.lower() or needle.lower() in person.email.lower()
        ]
        for person in matched_people[:2]:
            matches.append(
                SearchMatchOut(kind="participant", label=person.name, snippet=person.email)
            )

        segment = transcript_hits.get(meeting.id)
        if segment is not None:
            matches.append(
                SearchMatchOut(
                    kind="transcript",
                    label=f"{segment.speaker_name} in the transcript",
                    snippet=_snippet(segment.text, needle),
                    start_seconds=segment.start_seconds,
                )
            )

        summary = summaries.get(meeting.id)
        if summary is not None:
            haystacks = [summary.content, summary.decisions or "", summary.next_steps or ""]
            hit = next((text for text in haystacks if needle.lower() in text.lower()), None)
            if hit is not None:
                matches.append(
                    SearchMatchOut(kind="summary", label="AI summary", snippet=_snippet(hit, needle))
                )

        matched_topics = [topic.name for topic in meeting.topics if needle.lower() in topic.name.lower()]
        for name in matched_topics[:2]:
            matches.append(SearchMatchOut(kind="topic", label=f"Topic: {name}"))

        items.append(
            SearchResultOut(
                meeting_id=meeting.id,
                title=meeting.title,
                starts_at=meeting.starts_at,
                duration_minutes=meeting.duration_minutes,
                participants=[person.name for person in meeting.participants],
                matches=matches,
            )
        )

    return SearchResponse(query=needle, total=total, items=items)


def exists_participant(pattern: str):
    return (
        select(1)
        .select_from(meeting_participants)
        .join(Participant, Participant.id == meeting_participants.c.participant_id)
        .where(
            meeting_participants.c.meeting_id == Meeting.id,
            or_(Participant.name.ilike(pattern), Participant.email.ilike(pattern)),
        )
        .exists()
    )


def exists_transcript(pattern: str):
    return (
        select(1)
        .select_from(TranscriptSegment)
        .where(
            TranscriptSegment.meeting_id == Meeting.id,
            TranscriptSegment.text.ilike(pattern),
        )
        .exists()
    )


def exists_summary(pattern: str):
    return (
        select(1)
        .select_from(Summary)
        .where(
            Summary.meeting_id == Meeting.id,
            or_(
                Summary.content.ilike(pattern),
                Summary.key_points.ilike(pattern),
                Summary.decisions.ilike(pattern),
                Summary.next_steps.ilike(pattern),
            ),
        )
        .exists()
    )


def exists_topic(pattern: str):
    return (
        select(1)
        .select_from(meeting_topics)
        .join(Topic, Topic.id == meeting_topics.c.topic_id)
        .where(
            meeting_topics.c.meeting_id == Meeting.id,
            Topic.name.ilike(pattern),
        )
        .exists()
    )


def topic_directory(db: Session) -> TopicDirectoryResponse:
    owner = get_or_create_owner(db)
    rows = db.execute(
        select(Topic.name, func.count(func.distinct(meeting_topics.c.meeting_id)))
        .select_from(Topic)
        .join(meeting_topics, meeting_topics.c.topic_id == Topic.id)
        .join(Meeting, Meeting.id == meeting_topics.c.meeting_id)
        .where(Meeting.owner_id == owner.id)
        .group_by(Topic.name)
        .order_by(func.lower(Topic.name))
    ).all()
    items = [TopicCountOut(name=name, count=count) for name, count in rows]
    return TopicDirectoryResponse(total=len(items), items=items)
