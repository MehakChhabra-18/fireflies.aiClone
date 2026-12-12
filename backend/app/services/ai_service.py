"""Gemini-backed meeting intelligence.

Pipeline: load transcript â†’ build a timestamped prompt â†’ ask Gemini for JSON â†’
validate with Pydantic â†’ reconcile against the meeting's own participants and
transcript â†’ persist (summary, action items, topics/chapters) in one
transaction. Nothing is written until the model output has validated, so a
failed run never removes or overwrites existing data.
"""

import json
import logging
import re
from difflib import SequenceMatcher

from pydantic import ValidationError
from sqlalchemy import insert, select, update
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models import ActionItem, Meeting, Participant, Summary, Topic, TranscriptSegment
from app.models.meeting import meeting_topics
from app.schemas.ai import GeneratedActionItem, GeneratedMeetingIntelligence, GeneratedTopic
from app.schemas.meeting import GenerationStats, MeetingIntelligenceOut, SummaryOut
from app.services.errors import AIGenerationError
from app.services.gemini import DEFAULT_GEMINI_MODEL, generate_json, model_name
from app.services.meeting_service import NotFoundError, list_action_items, list_topics

logger = logging.getLogger(__name__)

# Well under the model's context window; long meetings are rejected rather than truncated.
MAX_TRANSCRIPT_CHARS = 400_000

SYSTEM_INSTRUCTION = """You are the meeting intelligence engine behind Meetly.
Analyse the meeting transcript you are given and respond with one JSON object.

Strict rules:
- Use only facts stated in the transcript. Never invent facts, names, numbers, decisions or deadlines.
- decisions: only explicit agreements ("we decided", "let's go with", "approved", "we will ship").
  Questions, options, opinions and general discussion are NOT decisions.
- next_steps: concrete follow-up steps that were discussed. Do not repeat decisions here.
- action_items: tasks a person agreed to do. Each has title, description, assignee and due_date.
  assignee must be copied exactly from the Participants list, and only when the transcript clearly
  identifies the owner; otherwise null. due_date must be YYYY-MM-DD only when a specific date is
  explicitly stated; otherwise null.
- topics: 3 to 8 main discussion topics in chronological order. name is a short lowercase label.
  start_seconds and end_seconds are integers copied from the transcript "t=" values (seconds),
  with start_seconds < end_seconds and both within the meeting length.
- overview: 2 to 4 factual sentences describing what the meeting covered and concluded.
- If the meeting already has action items or topics (listed in the prompt), reuse their exact wording
  when you mention the same task or topic again. Only add an item that is genuinely new.
- Use empty arrays when nothing applies. Never output Markdown, code fences or commentary.

Required JSON shape:
{"overview": string, "decisions": [string], "next_steps": [string],
 "action_items": [{"title": string, "description": string|null, "assignee": string|null, "due_date": "YYYY-MM-DD"|null}],
 "topics": [{"name": string, "description": string|null, "start_seconds": integer, "end_seconds": integer}]}"""


def format_timestamp(seconds: int) -> str:
    hours, remainder = divmod(max(seconds, 0), 3600)
    minutes, secs = divmod(remainder, 60)
    if hours:
        return f"{hours}:{minutes:02d}:{secs:02d}"
    return f"{minutes:02d}:{secs:02d}"


_WORD = re.compile(r"[a-z0-9]+")


def _normalise(text: str) -> str:
    return " ".join(_WORD.findall(text.casefold()))


def names_match(first: str, second: str) -> bool:
    """True when two task titles or topic names describe the same thing.

    Models rephrase on every run ("Send the deck" vs "Send the pricing deck"), so an exact
    match is not enough. The threshold is strict on purpose: "follow up with Priya" and
    "follow up with Daniel" must stay separate tasks.
    """

    a, b = _normalise(first), _normalise(second)
    if not a or not b:
        return False
    if a == b:
        return True
    if SequenceMatcher(None, a, b).ratio() >= 0.9:
        return True
    words_a, words_b = set(a.split()), set(b.split())
    smaller = min(len(words_a), len(words_b))
    return smaller >= 3 and len(words_a & words_b) / smaller >= 0.9


def build_transcript_text(segments: list[TranscriptSegment]) -> str:
    """One line per turn: exact seconds for the model, readable clock for humans."""

    return "\n".join(
        f"[t={segment.start_seconds}s {format_timestamp(segment.start_seconds)}] "
        f"{segment.speaker_name}: {segment.text}"
        for segment in segments
    )


def build_prompt(
    meeting: Meeting,
    participant_names: list[str],
    transcript_length_seconds: int,
    transcript_text: str,
    existing_task_titles: list[str],
    existing_topic_names: list[str],
) -> str:
    names = ", ".join(participant_names) if participant_names else "unknown"
    tasks = "\n".join(f"- {title}" for title in existing_task_titles) or "(none)"
    topics = ", ".join(existing_topic_names) or "(none)"
    return (
        f"Meeting title: {meeting.title}\n"
        f"Scheduled: {meeting.starts_at:%Y-%m-%d}\n"
        f"Planned duration: {meeting.duration_minutes} minutes; "
        f"transcript ends at t={transcript_length_seconds}s\n"
        f"Participants: {names}\n"
        f"Existing action items (reuse this wording for the same task):\n{tasks}\n"
        f"Existing topics (reuse this name for the same topic): {topics}\n\n"
        f"Transcript:\n{transcript_text}"
    )


def _model_name() -> str:
    return model_name()


def _call_gemini(prompt: str) -> str:
    return generate_json(SYSTEM_INSTRUCTION, prompt)


_CODE_FENCE = re.compile(r"^```(?:json)?\s*|\s*```$", re.IGNORECASE)


def parse_model_output(raw: str) -> GeneratedMeetingIntelligence:
    """Parse and validate the model's text. Raises AIGenerationError on any failure."""

    cleaned = _CODE_FENCE.sub("", raw.strip()).strip()
    try:
        payload = json.loads(cleaned)
    except json.JSONDecodeError as exc:
        logger.warning("Gemini output was not valid JSON: %s", exc)
        raise AIGenerationError("Gemini returned malformed JSON. Try regenerating.", 502) from exc

    if not isinstance(payload, dict):
        raise AIGenerationError("Gemini returned JSON that is not an object. Try regenerating.", 502)

    try:
        return GeneratedMeetingIntelligence.model_validate(payload)
    except ValidationError as exc:
        logger.warning("Gemini output failed validation: %s", exc.error_count())
        raise AIGenerationError(
            "Gemini's response did not include a usable overview. Try regenerating.", 502
        ) from exc


def _bullets(items: list[str]) -> str | None:
    """Store lists as '- item' lines, matching the format of seeded summaries."""

    return "\n".join(f"- {item}" for item in items) if items else None


LOCAL_SUMMARY_MODEL = "local-extractive"
_DECISION = re.compile(
    r"\b(decided|decision|agreed|approved|approve|go with|let's|we will|we'll|sign off|signed off)\b",
    re.IGNORECASE,
)
_NEXT_STEP = re.compile(
    r"\b(next step|follow up|follow-up|need to|needs to|should|will send|will review|"
    r"will prepare|will schedule|action item|revisit|circle back|by (?:monday|tuesday|wednesday|"
    r"thursday|friday|saturday|sunday))\b",
    re.IGNORECASE,
)
_ACTION = re.compile(
    r"\b(send|prepare|review|schedule|follow up|follow-up|fix|build|ship|update|"
    r"confirm|share|draft|investigate|check|complete|assign|create|move|test|verify)\b",
    re.IGNORECASE,
)
_SENTENCE_SPLIT = re.compile(r"(?<=[.!?])\s+")


def _sentences(text: str) -> list[str]:
    return [part.strip() for part in _SENTENCE_SPLIT.split(text) if part.strip()]


def _extract_sentences(
    segments: list[TranscriptSegment], pattern: re.Pattern[str], limit: int
) -> list[str]:
    found: list[str] = []
    for segment in segments:
        for sentence in _sentences(segment.text):
            if pattern.search(sentence) and sentence not in found:
                found.append(sentence[:500])
                if len(found) >= limit:
                    return found
    return found


def _local_topics(
    db: Session, meeting: Meeting, segments: list[TranscriptSegment], transcript_length: int
) -> list[GeneratedTopic]:
    existing = db.execute(
        select(Topic.name, meeting_topics.c.start_seconds, meeting_topics.c.end_seconds)
        .join(meeting_topics, meeting_topics.c.topic_id == Topic.id)
        .where(meeting_topics.c.meeting_id == meeting.id)
        .order_by(meeting_topics.c.start_seconds.asc())
    ).all()
    topics: list[GeneratedTopic] = []
    for name, start, end in existing:
        if start is None or end is None or end <= start:
            continue
        topics.append(
            GeneratedTopic(
                name=name,
                description=None,
                start_seconds=max(0, start),
                end_seconds=min(end, transcript_length),
            )
        )
    if topics:
        return topics

    labels = ["opening discussion", "main discussion", "closing discussion"]
    chunk_size = max(1, len(segments) // 3)
    chunks = [segments[index : index + chunk_size] for index in range(0, len(segments), chunk_size)]
    for index, chunk in enumerate(chunks[:3]):
        if not chunk:
            continue
        start = max(0, chunk[0].start_seconds)
        end = min(transcript_length, chunk[-1].end_seconds)
        if end <= start:
            end = min(transcript_length, start + 1)
        if end <= start:
            continue
        topics.append(
            GeneratedTopic(
                name=labels[index] if len(chunks) >= 3 else f"discussion {index + 1}",
                description=None,
                start_seconds=start,
                end_seconds=end,
            )
        )
    return topics


def _local_intelligence(
    db: Session,
    meeting: Meeting,
    segments: list[TranscriptSegment],
    participants_by_name: dict[str, Participant],
    transcript_length: int,
) -> GeneratedMeetingIntelligence:
    """Deterministic extractive fallback used when Gemini is unavailable.

    It never invents facts: it quotes/condenses the transcript and reuses existing
    topic chapters. The summary is explicitly labelled as local, not Gemini output.
    """

    opening = " ".join(segment.text.strip() for segment in segments[:2])
    overview = (
        f"Local extractive summary (AI unavailable). {meeting.title}: "
        f"{opening}"
    )[:3900]
    decisions = _extract_sentences(segments, _DECISION, 4)
    next_steps = _extract_sentences(segments, _NEXT_STEP, 4)

    action_items: list[GeneratedActionItem] = []
    for segment in segments:
        for sentence in _sentences(segment.text):
            if not _ACTION.search(sentence):
                continue
            title = sentence.strip().lstrip("-•* ")[:240]
            if not title or any(names_match(title, item.title) for item in action_items):
                continue
            assignee = (
                segment.speaker_name
                if segment.speaker_name.strip().lower() in participants_by_name
                else None
            )
            action_items.append(
                GeneratedActionItem(
                    title=title,
                    description=None,
                    assignee=assignee,
                    due_date=None,
                )
            )
            if len(action_items) >= 5:
                break
        if len(action_items) >= 5:
            break

    if not next_steps:
        next_steps = [item.title for item in action_items[:3]]

    return GeneratedMeetingIntelligence(
        overview=overview,
        decisions=decisions,
        next_steps=next_steps,
        action_items=action_items,
        topics=_local_topics(db, meeting, segments, transcript_length),
    )


def _apply_summary(
    db: Session, meeting: Meeting, parsed: GeneratedMeetingIntelligence, model: str
) -> Summary:
    summary = db.scalar(select(Summary).where(Summary.meeting_id == meeting.id))
    if summary is None:
        summary = Summary(meeting_id=meeting.id)
        db.add(summary)

    summary.content = parsed.overview
    summary.decisions = _bullets(parsed.decisions)
    summary.next_steps = _bullets(parsed.next_steps)
    summary.generated_by = model
    return summary


def _resolve_assignee(
    item: GeneratedActionItem, participants_by_name: dict[str, Participant]
) -> Participant | None:
    """Only link an assignee to a real participant by exact (case-insensitive) name."""

    if item.assignee is None:
        return None
    return participants_by_name.get(item.assignee.strip().lower())


def _sync_action_items(
    db: Session,
    meeting: Meeting,
    generated: list[GeneratedActionItem],
    participants_by_name: dict[str, Participant],
) -> tuple[int, int]:
    """Add new tasks; fill blanks on tasks that already exist by title.

    Existing tasks are matched by case-insensitive title so regeneration never
    duplicates them. User edits are never overwritten and nothing is deleted.
    """

    known: list[ActionItem] = list(meeting.action_items)
    next_position = max((item.position for item in known), default=-1) + 1
    added = 0
    updated = 0

    for item in generated:
        assignee = _resolve_assignee(item, participants_by_name)

        current = next((task for task in known if names_match(task.title, item.title)), None)
        if current is None:
            new_task = ActionItem(
                meeting_id=meeting.id,
                title=item.title,
                description=item.description,
                assignee_id=assignee.id if assignee else None,
                due_date=item.due_date,
                status="open",
                position=next_position,
            )
            db.add(new_task)
            known.append(new_task)
            next_position += 1
            added += 1
            continue

        changed = False
        if current.description is None and item.description:
            current.description = item.description
            changed = True
        if current.assignee_id is None and assignee is not None:
            current.assignee_id = assignee.id
            changed = True
        if current.due_date is None and item.due_date is not None:
            current.due_date = item.due_date
            changed = True
        if changed:
            updated += 1

    return added, updated


def _chapter_bounds(topic: GeneratedTopic, transcript_length: int) -> tuple[int, int] | None:
    """Keep chapters inside the real transcript; drop ones that fall outside it."""

    if topic.start_seconds >= transcript_length:
        return None
    end = min(topic.end_seconds, transcript_length)
    if end <= topic.start_seconds:
        return None
    return topic.start_seconds, end


def _resolve_topic(db: Session, linked_names: dict[str, str], name: str) -> Topic:
    """Reuse the meeting's topic that matches `name`, else the shared topic, else create it."""

    matched_id = next((topic_id for topic_id, known in linked_names.items() if names_match(known, name)), None)
    if matched_id is not None:
        topic = db.get(Topic, matched_id)
        if topic is not None:
            return topic

    topic = db.scalar(select(Topic).where(Topic.name == name))
    if topic is None:
        topic = Topic(name=name)
        db.add(topic)
        db.flush()
    linked_names[topic.id] = topic.name
    return topic


def _sync_topics(
    db: Session,
    meeting: Meeting,
    generated: list[GeneratedTopic],
    transcript_length: int,
) -> tuple[int, int]:
    """Upsert topic links with chapter timing; clear timing from stale chapters.

    Topics are shared across meetings, so chapter timing is stored on the
    meeting_topics link rather than on the Topic row.
    """

    links = {
        row.topic_id: row
        for row in db.execute(
            select(meeting_topics).where(meeting_topics.c.meeting_id == meeting.id)
        ).all()
    }
    linked_names: dict[str, str] = {
        topic_id: name
        for topic_id, name in db.execute(
            select(Topic.id, Topic.name)
            .join(meeting_topics, meeting_topics.c.topic_id == Topic.id)
            .where(meeting_topics.c.meeting_id == meeting.id)
        ).all()
    }
    added = 0
    chapters = 0
    kept_topic_ids: set[str] = set()

    for topic in generated:
        bounds = _chapter_bounds(topic, transcript_length)
        if bounds is None:
            continue
        start, end = bounds

        shared = _resolve_topic(db, linked_names, topic.name)
        if shared.id in kept_topic_ids:
            continue

        values = {
            "description": topic.description,
            "start_seconds": start,
            "end_seconds": end,
        }
        if shared.id in links:
            db.execute(
                update(meeting_topics)
                .where(
                    meeting_topics.c.meeting_id == meeting.id,
                    meeting_topics.c.topic_id == shared.id,
                )
                .values(**values)
            )
        else:
            db.execute(
                insert(meeting_topics).values(
                    meeting_id=meeting.id, topic_id=shared.id, **values
                )
            )
            added += 1
        kept_topic_ids.add(shared.id)
        chapters += 1

    for topic_id, row in links.items():
        if topic_id not in kept_topic_ids and row.start_seconds is not None:
            db.execute(
                update(meeting_topics)
                .where(
                    meeting_topics.c.meeting_id == meeting.id,
                    meeting_topics.c.topic_id == topic_id,
                )
                .values(description=None, start_seconds=None, end_seconds=None)
            )

    return added, chapters


def generate_meeting_intelligence(db: Session, meeting_id: str) -> MeetingIntelligenceOut:
    """Run the full pipeline for one meeting and return what was saved."""

    meeting = db.get(Meeting, meeting_id)
    if meeting is None:
        raise NotFoundError("Meeting not found")

    segments = list(
        db.scalars(
            select(TranscriptSegment)
            .where(TranscriptSegment.meeting_id == meeting.id)
            .order_by(TranscriptSegment.sequence.asc())
        ).all()
    )
    if not segments:
        raise AIGenerationError("This meeting has no transcript to summarise.", 422)

    transcript_text = build_transcript_text(segments)
    if len(transcript_text) > MAX_TRANSCRIPT_CHARS:
        raise AIGenerationError("This transcript is too long to summarise in one request.", 413)

    transcript_length = max(segment.end_seconds for segment in segments)
    participants = list(meeting.participants)
    prompt = build_prompt(
        meeting,
        [participant.name for participant in participants],
        transcript_length,
        transcript_text,
        [item.title for item in meeting.action_items],
        [topic.name for topic in meeting.topics],
    )

    model = _model_name()
    try:
        raw = _call_gemini(prompt)
        parsed = parse_model_output(raw)
    except AIGenerationError as exc:
        if not exc.fallback:
            raise
        logger.warning(
            "Gemini summary unavailable for meeting %s; using local extractive fallback (%s)",
            meeting_id,
            exc,
        )
        participants_by_name = {
            participant.name.strip().lower(): participant for participant in participants
        }
        parsed = _local_intelligence(
            db,
            meeting,
            segments,
            participants_by_name,
            transcript_length,
        )
        model = LOCAL_SUMMARY_MODEL
    participants_by_name = {participant.name.strip().lower(): participant for participant in participants}

    try:
        _apply_summary(db, meeting, parsed, model)
        items_added, items_updated = _sync_action_items(
            db, meeting, parsed.action_items, participants_by_name
        )
        topics_added, chapters_total = _sync_topics(
            db, meeting, parsed.topics, transcript_length
        )
        db.commit()
    except SQLAlchemyError as exc:
        db.rollback()
        logger.exception("Failed to persist generated intelligence for meeting %s", meeting_id)
        raise AIGenerationError(
            "Generated results could not be saved. Existing data was left unchanged.", 500
        ) from exc

    logger.info(
        "Generated intelligence for meeting %s with %s (items +%d/~%d, topics +%d, chapters %d)",
        meeting_id,
        model,
        items_added,
        items_updated,
        topics_added,
        chapters_total,
    )

    summary = db.scalar(select(Summary).where(Summary.meeting_id == meeting_id))
    if summary is None:
        raise AIGenerationError("Summary was not found after saving.", 500)

    return MeetingIntelligenceOut(
        meeting_id=meeting_id,
        summary=SummaryOut.model_validate(summary),
        action_items=list_action_items(db, meeting_id).items,
        topics=list_topics(db, meeting_id).items,
        stats=GenerationStats(
            action_items_added=items_added,
            action_items_updated=items_updated,
            topics_added=topics_added,
            chapters_total=chapters_total,
        ),
    )
