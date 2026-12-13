"""Offline checks for the AI summary pipeline.

Runs against a throwaway SQLite file (never meetly.db). Gemini is replaced by
canned model output, so validation, evidence grounding, persistence, timestamp
snapping and failure safety are deterministic. It does NOT prove that the live
Gemini API works; see scripts/ai_live_check.py for that.

Usage (from backend/):  .\\.venv\\Scripts\\python.exe scripts\\ai_pipeline_check.py
"""

import json
import os
import re
import sys
import tempfile
from datetime import datetime
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_ROOT))

TEMP_DB = Path(tempfile.gettempdir()) / "meetly_ai_pipeline_check.db"
if TEMP_DB.exists():
    TEMP_DB.unlink()
os.environ["DATABASE_URL"] = f"sqlite:///{TEMP_DB.as_posix()}"
os.environ["GEMINI_API_KEY"] = "mocked-key"

from sqlalchemy import func, select  # noqa: E402

from app.database.migrations import apply_migrations  # noqa: E402
from app.database.seed import seed_database  # noqa: E402
from app.database.session import SessionLocal, init_db  # noqa: E402
from app.models import (  # noqa: E402
    ActionItem,
    Meeting,
    Participant,
    Summary,
    Topic,
    TranscriptSegment,
    User,
)
from app.models.meeting import meeting_topics  # noqa: E402
from app.services import ai_service  # noqa: E402
from app.services.ai_service import (  # noqa: E402
    AIGenerationError,
    ground_intelligence,
    parse_model_output,
)

passed = 0
failed = 0


def check(label: str, condition: bool, detail: str = "") -> None:
    global passed, failed
    if condition:
        passed += 1
        print(f"  PASS  {label}")
    else:
        failed += 1
        print(f"  FAIL  {label} {detail}")


def expect_error(label: str, fn, status: int, contains: str | None = None) -> None:
    try:
        fn()
    except AIGenerationError as exc:
        ok = exc.status_code == status and (contains is None or contains in exc.message)
        check(label, ok, f"(got {exc.status_code}: {exc.message})")
        return
    check(label, False, "(no error raised)")


def counts(db) -> dict[str, int]:
    return {
        "action_items": db.scalar(select(func.count()).select_from(ActionItem)) or 0,
        "summaries": db.scalar(select(func.count()).select_from(Summary)) or 0,
        "topics": db.scalar(select(func.count()).select_from(Topic)) or 0,
        "links": db.scalar(select(func.count()).select_from(meeting_topics)) or 0,
    }


def point(text: str, evidence: str) -> dict[str, str]:
    return {"text": text, "evidence": evidence}


def make_meeting(db, title: str, segment_count: int) -> str:
    """A realistic meeting with a long transcript, two known participants and no summary."""

    owner = db.scalar(select(User))
    people = list(db.scalars(select(Participant).order_by(Participant.name).limit(2)))
    meeting = Meeting(
        title=title,
        owner_id=owner.id,
        starts_at=datetime(2026, 12, 12, 9, 0),
        duration_minutes=max(10, segment_count),
        status="processed",
    )
    meeting.participants = people
    db.add(meeting)
    db.flush()

    lines = [
        "We decided to move the launch to the twelfth and keep the old path behind a flag.",
        "I will send the updated reconciliation report to Priya by Friday.",
        "The main risk is the firmware update taking each terminal offline for four minutes.",
        "Can you review the migration checklist before the next planning meeting?",
        "The settlement job resumed from its last checkpoint without duplicating a payment.",
        "Support saw three escalations this week, all related to the new invoice export.",
    ]
    for index in range(segment_count):
        speaker = people[index % len(people)].name if people else "Unknown Speaker"
        db.add(
            TranscriptSegment(
                meeting_id=meeting.id,
                sequence=index + 1,
                speaker_name=speaker,
                start_seconds=index * 10,
                end_seconds=index * 10 + 9,
                text=lines[index % len(lines)],
            )
        )
    db.commit()
    return meeting.id


init_db()
apply_migrations()
seed_database()

db = SessionLocal()
seeded = db.scalar(select(Meeting).order_by(Meeting.starts_at).limit(1))
seeded_id = seeded.id
seeded_item_title = db.scalar(
    select(ActionItem.title).where(ActionItem.meeting_id == seeded_id).limit(1)
)
seeded_topic_name = seeded.topics[0].name
seeded_segments = list(
    db.scalars(
        select(TranscriptSegment)
        .where(TranscriptSegment.meeting_id == seeded_id)
        .order_by(TranscriptSegment.sequence)
    ).all()
)
seeded_starts = sorted({segment.start_seconds for segment in seeded_segments})
seeded_end = max(segment.end_seconds for segment in seeded_segments)
seeded_participant = seeded.participants[0].name
db.close()

long_meeting_id = make_meeting(SessionLocal(), "Long transcript — quarter close", 300)
long_id = long_meeting_id
db = SessionLocal()
long_segments = list(
    db.scalars(
        select(TranscriptSegment)
        .where(TranscriptSegment.meeting_id == long_id)
        .order_by(TranscriptSegment.sequence)
    ).all()
)
long_starts = {segment.start_seconds for segment in long_segments}
long_decision = next(
    segment.text
    for segment in long_segments
    if re.search(r"\b(decided|agreed|approved|go with|we will)\b", segment.text, re.I)
)
long_action = next(
    segment.text for segment in long_segments if segment.text.startswith("I will send")
)
long_quote = long_segments[0].text
db.close()

print("== parsing and validation (no network) ==")
good = {
    "overview": "The team reviewed the sprint and agreed on next steps.",
    "key_points": [point("The sprint was reviewed", "we reviewed the sprint")],
    "decisions": [point("Ship the invoice export this sprint", "we will ship the invoice export")],
    "next_steps": [point("Book legal office hours", "I will book legal office hours")],
    "action_items": [
        {
            "title": "Draft release note",
            "description": None,
            "assignee": None,
            "due_date": None,
            "evidence": "I will draft the release note",
        }
    ],
    "topics": [{"name": "Release", "description": "x", "start_seconds": 0, "end_seconds": 60}],
}
parsed = parse_model_output(json.dumps(good))
check("valid JSON parses", parsed.overview.startswith("The team"))
check("key points parse with evidence", parsed.key_points[0].evidence == "we reviewed the sprint")
check("topic names are normalised to lowercase", parsed.topics[0].name == "release")

fenced = parse_model_output("```json\n" + json.dumps(good) + "\n```")
check("markdown-fenced JSON is accepted", fenced.decisions[0].text == good["decisions"][0]["text"])

legacy = parse_model_output(
    json.dumps({"overview": "Legacy shape.", "decisions": ["Plain string decision"]})
)
check("legacy string points are tolerated", legacy.decisions[0].text == "Plain string decision")
check("legacy string points carry no evidence", legacy.decisions[0].evidence == "")

expect_error("non-JSON text is rejected with 502", lambda: parse_model_output("not json at all"), 502)
expect_error("JSON array instead of object is rejected", lambda: parse_model_output("[1,2]"), 502)
expect_error("missing overview is rejected", lambda: parse_model_output('{"decisions": []}'), 502)
expect_error("empty overview is rejected", lambda: parse_model_output('{"overview": "  "}'), 502)

tolerant = parse_model_output(
    json.dumps(
        {
            "overview": "Summary text.",
            "decisions": None,
            "action_items": [
                {"title": "Good task", "due_date": "2026-12-20", "evidence": "good task"},
                {"title": "   "},
                "not an object",
                {"title": "Bad date", "due_date": "next Friday", "evidence": "bad date"},
            ],
            "topics": [
                {"name": "ok", "start_seconds": 10, "end_seconds": 20},
                {"name": "backwards", "start_seconds": 30, "end_seconds": 10},
                {"name": "negative", "start_seconds": -5, "end_seconds": 10},
            ],
        }
    )
)
check("null decisions become an empty list", tolerant.decisions == [])
check(
    "invalid action items are dropped individually",
    [i.title for i in tolerant.action_items] == ["Good task", "Bad date"],
)
check("unparseable due date becomes null, item kept", tolerant.action_items[1].due_date is None)
check("valid due date is parsed", str(tolerant.action_items[0].due_date) == "2026-12-20")
check("backwards and negative chapters are dropped", [t.name for t in tolerant.topics] == ["ok"])

print("== evidence grounding ==")
grounded = ground_intelligence(
    parse_model_output(
        json.dumps(
            {
                "overview": "Grounding.",
                "key_points": [
                    point("Real point", long_quote),
                    point("Invented point", "the team approved a budget of one million dollars"),
                ],
                "decisions": [
                    point("Real decision", long_decision),
                    point("Invented decision", "we decided to acquire the competitor"),
                ],
                "next_steps": [point("Invented next step", "someone will rewrite the platform")],
                "action_items": [
                    {
                        "title": "Real task",
                        "evidence": long_action,
                        "assignee": None,
                        "due_date": None,
                    },
                    {
                        "title": "Invented task",
                        "evidence": "I will hire ten engineers by Monday",
                        "assignee": None,
                        "due_date": None,
                    },
                ],
                "topics": [],
            }
        )
    ),
    "\n".join(segment.text for segment in long_segments),
)
check("real key point kept", [p.text for p in grounded.key_points] == ["Real point"])
check("invented key point dropped", all("Invented" not in p.text for p in grounded.key_points))
check("real decision kept", [p.text for p in grounded.decisions] == ["Real decision"])
check("invented decision dropped", all("Invented" not in p.text for p in grounded.decisions))
check("invented next step dropped", grounded.next_steps == [])
check("real action item kept", [i.title for i in grounded.action_items] == ["Real task"])
check("invented action item dropped", all(i.title != "Invented task" for i in grounded.action_items))
check(
    "empty evidence is dropped",
    ground_intelligence(
        parse_model_output(json.dumps({"overview": "x", "decisions": ["no evidence"]})),
        "\n".join(segment.text for segment in long_segments),
    ).decisions
    == [],
)

print("== title similarity (regeneration de-duplication) ==")
check("exact title matches", ai_service.names_match("Send the deck", "send the deck!"))
check(
    "rephrased title with same words matches",
    ai_service.names_match("Send the deck to Priya", "Send the deck to Priya."),
)
check(
    "tasks for different people stay separate",
    not ai_service.names_match("Follow up with Priya on the rota", "Follow up with Daniel on the rota"),
)
check("unrelated tasks stay separate", not ai_service.names_match("Book legal office hours", "Draft release note"))
check("blank titles never match", not ai_service.names_match("  ", ""))

print("== transcript formatting ==")
check("timestamp under an hour is mm:ss", ai_service.format_timestamp(125) == "02:05")
check("timestamp over an hour is h:mm:ss", ai_service.format_timestamp(3725) == "1:02:05")

print("== persistence, regeneration and failure safety (mocked model) ==")
calls: list[str] = []


def canned(payload: dict) -> str:
    return json.dumps(payload)


seeded_evidence = seeded_segments[0].text
seeded_decision_evidence = next(
    (
        segment.text
        for segment in seeded_segments
        if re.search(r"\b(decided|agreed|approved|we will|let's)\b", segment.text, re.I)
    ),
    seeded_segments[0].text,
)

first_run = {
    "overview": "First pass overview.",
    "key_points": [
        point("The opening context was reviewed", seeded_evidence),
        point("An invented key point", "the board approved a new office in Lisbon"),
    ],
    "decisions": [
        point("Adopt the new plan", seeded_decision_evidence),
        point("An invented decision", "we decided to cancel the project entirely"),
    ],
    "next_steps": [point("Send the notes", seeded_evidence)],
    "action_items": [
        {
            "title": seeded_item_title.upper(),
            "description": "Filled from AI",
            "assignee": seeded_participant,
            "due_date": None,
            "evidence": seeded_evidence,
        },
        {
            "title": "Brand new task",
            "description": "Created by AI",
            "assignee": "Nobody Known",
            "due_date": "2026-12-22",
            "evidence": seeded_evidence,
        },
        {
            "title": "Brand new task",
            "description": "duplicate in same output",
            "assignee": None,
            "due_date": None,
            "evidence": seeded_evidence,
        },
        {
            "title": "Invented task",
            "description": "not supported by the transcript",
            "assignee": None,
            "due_date": None,
            "evidence": "I will personally rewrite the entire billing system tonight",
        },
    ],
    "topics": [
        {
            "name": seeded_topic_name.upper(),
            "description": "Opening",
            "start_seconds": seeded_starts[0] + 3,
            "end_seconds": seeded_starts[-1] + 30,
        },
        {
            "name": "fresh chapter",
            "description": "Middle",
            "start_seconds": seeded_starts[len(seeded_starts) // 2] + 4,
            "end_seconds": seeded_end + 500,
        },
        {
            "name": "outside transcript",
            "description": "Ghost",
            "start_seconds": seeded_end + 10,
            "end_seconds": seeded_end + 90,
        },
    ],
}


def fake_call(_prompt: str) -> str:
    calls.append(_prompt)
    return canned(first_run)


ai_service._call_gemini = fake_call

db = SessionLocal()
before = counts(db)
result = ai_service.generate_meeting_intelligence(db, seeded_id)
db.close()

check("model prompt contained the transcript with timestamps", "[t=" in calls[-1] and "Transcript:" in calls[-1])
check("summary content saved from overview", result.summary.content == "First pass overview.")
check("generated_by records the model id", result.summary.generated_by == ai_service._model_name())
check("key points stored as bullet lines", result.summary.key_points == "- The opening context was reviewed")
check("invented key point never persisted", "invented key point" not in (result.summary.key_points or "").lower())
check("decisions stored as bullet lines", result.summary.decisions == "- Adopt the new plan")
check("invented decision never persisted", "invented decision" not in (result.summary.decisions or "").lower())
check("next steps stored as bullet lines", result.summary.next_steps == "- Send the notes")
check("local fallback notice absent for a live-model run", result.notice is None)

seeded_matches = [i for i in result.action_items if i.title.casefold() == seeded_item_title.casefold()]
check("seeded task matched by case-insensitive title, not duplicated", len(seeded_matches) == 1)
check("only the genuinely new title is added", result.stats.action_items_added == 1, str(result.stats))
check("invented task never persisted", all(i.title != "Invented task" for i in result.action_items))

assigned = [i for i in result.action_items if i.title == "Brand new task"]
check("unknown assignee stays null", len(assigned) == 1 and assigned[0].assignee_id is None)
check(
    "valid due date saved",
    any(str(i.due_date) == "2026-12-22" for i in result.action_items if i.title == "Brand new task"),
)

valid_chapters = [t for t in result.topics if t.start_seconds is not None]
check("ghost chapter outside the transcript dropped", all(t.name != "outside transcript" for t in result.topics))
check(
    "chapter end clamped to transcript length",
    any(t.name == "fresh chapter" and t.end_seconds == seeded_end for t in valid_chapters),
)
check(
    "chapter starts snap to a real transcript turn",
    all(t.start_seconds in set(seeded_starts) for t in valid_chapters),
    str([t.start_seconds for t in valid_chapters]),
)
check(
    "chapters are returned in chronological order",
    [t.start_seconds for t in valid_chapters] == sorted(t.start_seconds for t in valid_chapters),
)

db = SessionLocal()
after_first = counts(db)
db.close()
check("summary count unchanged (updated in place, no duplicate)", after_first["summaries"] == before["summaries"], str(after_first))
check("new action items and links were written", after_first["action_items"] > before["action_items"] and after_first["links"] > before["links"])

second = ai_service.generate_meeting_intelligence(SessionLocal(), seeded_id)
db = SessionLocal()
after_second = counts(db)
db.close()
check("regeneration adds zero action items", second.stats.action_items_added == 0, str(second.stats))
check("regeneration adds zero topics", second.stats.topics_added == 0, str(second.stats))
check("row counts identical after regeneration", after_second == after_first, f"{after_first} vs {after_second}")
check(
    "seeded action item still present exactly once",
    sum(1 for i in second.action_items if i.title.casefold() == seeded_item_title.casefold()) == 1,
)

shrunk = dict(
    first_run,
    topics=[{"name": "only topic", "description": None, "start_seconds": 0, "end_seconds": 30}],
)
ai_service._call_gemini = lambda _p: canned(shrunk)
third = ai_service.generate_meeting_intelligence(SessionLocal(), seeded_id)
stale_cleared = [t for t in third.topics if t.start_seconds is not None and t.name == "fresh chapter"]
check("chapter removed from new output loses timing, link kept", not stale_cleared)

print("== preserving an existing summary when regeneration fails ==")
ai_service._call_gemini = lambda _p: (_ for _ in ()).throw(AIGenerationError("simulated outage", 502))
before_fail = counts(SessionLocal())
expect_error(
    "gemini failure surfaces as 502 and says the summary was kept",
    lambda: ai_service.generate_meeting_intelligence(SessionLocal(), seeded_id),
    502,
    "left unchanged",
)
after_fail = counts(SessionLocal())
check("failed generation deletes nothing and writes nothing", before_fail == after_fail, f"{before_fail} vs {after_fail}")

db = SessionLocal()
preserved = db.scalar(select(Summary).where(Summary.meeting_id == seeded_id))
check("existing summary content is unchanged", preserved is not None and preserved.content == "First pass overview.")
check("existing key points are unchanged", preserved is not None and preserved.key_points == "- The opening context was reviewed")
db.close()

quota = AIGenerationError("Gemini rate limit or quota exceeded. Wait a moment and try again.", 502, fallback=True)
ai_service._call_gemini = lambda _p: (_ for _ in ()).throw(quota)
expect_error(
    "quota exhaustion with an existing summary is a 502 and keeps it",
    lambda: ai_service.generate_meeting_intelligence(SessionLocal(), seeded_id),
    502,
    "left unchanged",
)
db = SessionLocal()
still_preserved = db.scalar(select(Summary).where(Summary.meeting_id == seeded_id))
check(
    "quota failure did not overwrite the AI summary",
    still_preserved is not None and still_preserved.generated_by == ai_service._model_name(),
)
db.close()

ai_service._call_gemini = lambda _p: "{ this is not json"
expect_error(
    "malformed model output surfaces as 502",
    lambda: ai_service.generate_meeting_intelligence(SessionLocal(), seeded_id),
    502,
    "left unchanged",
)
db = SessionLocal()
after_malformed = db.scalar(select(Summary).where(Summary.meeting_id == seeded_id))
check(
    "malformed output left the summary untouched",
    after_malformed is not None and after_malformed.content == "First pass overview.",
)
db.close()

print("== local fallback when no summary exists ==")
fallback_id = make_meeting(SessionLocal(), "Fallback — no summary yet", 60)
ai_service._call_gemini = lambda _p: (_ for _ in ()).throw(quota)
fallback = ai_service.generate_meeting_intelligence(SessionLocal(), fallback_id)
check("fallback saved a summary", fallback.summary.content.startswith("Local extractive summary"))
check("fallback is labelled local-extractive", fallback.summary.generated_by == ai_service.LOCAL_SUMMARY_MODEL)
check("fallback returns an explanatory notice", bool(fallback.notice and "local extractive" in fallback.notice))
check("fallback produced key points", bool(fallback.summary.key_points))
check("fallback did not invent a participant", all(i.assignee is None or i.assignee.name for i in fallback.action_items))

db = SessionLocal()
fallback_row = db.scalar(select(Summary).where(Summary.meeting_id == fallback_id))
check("fallback summary persisted", fallback_row is not None and fallback_row.generated_by == ai_service.LOCAL_SUMMARY_MODEL)
fallback_content = fallback_row.content if fallback_row else None
db.close()

ai_service._call_gemini = lambda _p: (_ for _ in ()).throw(quota)
expect_error(
    "second quota failure now preserves the local summary",
    lambda: ai_service.generate_meeting_intelligence(SessionLocal(), fallback_id),
    502,
    "left unchanged",
)
db = SessionLocal()
after_second_quota = db.scalar(select(Summary).where(Summary.meeting_id == fallback_id))
check(
    "local summary was not replaced by another fallback run",
    after_second_quota is not None and after_second_quota.content == fallback_content,
)
db.close()

print("== long transcript (300 turns) ==")
long_payload = {
    "overview": "The quarter-close meeting covered launch timing, reconciliation and firmware risk.",
    "key_points": [point("Launch timing and reconciliation were discussed", long_quote)],
    "decisions": [point("Keep the old path behind a flag", long_decision)],
    "next_steps": [point("Send the reconciliation report by Friday", long_action)],
    "action_items": [
        {
            "title": "Send the updated reconciliation report",
            "description": None,
            "assignee": "Daniel Okafor",
            "due_date": None,
            "evidence": long_action,
        }
    ],
    "topics": [
        {"name": "opening", "description": None, "start_seconds": 1234, "end_seconds": 2000},
        {"name": "closing", "description": None, "start_seconds": 2500, "end_seconds": 2999},
    ],
}
long_calls: list[str] = []


def long_call(prompt: str) -> str:
    long_calls.append(prompt)
    return canned(long_payload)


ai_service._call_gemini = long_call
long_result = ai_service.generate_meeting_intelligence(SessionLocal(), long_id)
check(
    "300-turn transcript was sent in one prompt",
    long_quote in long_calls[-1] and len(long_calls[-1]) > 10_000,
)
check("long transcript summary saved", long_result.summary.content.startswith("The quarter-close"))
check("long transcript key points saved", bool(long_result.summary.key_points))
check("long transcript action item saved", any(i.title == "Send the updated reconciliation report" for i in long_result.action_items))
check(
    "fabricated 1234s chapter snapped to a real turn",
    all(t.start_seconds in long_starts for t in long_result.topics if t.start_seconds is not None),
    str([t.start_seconds for t in long_result.topics]),
)
check(
    "snapped chapter is within ten seconds of the model value",
    any(abs((t.start_seconds or 0) - 1234) <= 10 for t in long_result.topics),
)

print("== missing transcript ==")
db = SessionLocal()
owner = db.scalar(select(User))
empty = Meeting(
    title="No transcript",
    owner_id=owner.id,
    starts_at=datetime(2026, 12, 12, 10, 0),
    duration_minutes=30,
    status="processed",
)
db.add(empty)
db.commit()
empty_id = empty.id
db.close()
expect_error(
    "a meeting with no transcript is rejected with 422",
    lambda: ai_service.generate_meeting_intelligence(SessionLocal(), empty_id),
    422,
)

from app.services import NotFoundError  # noqa: E402

try:
    ai_service.generate_meeting_intelligence(SessionLocal(), "missing-id")
    check("unknown meeting raises NotFoundError", False)
except NotFoundError:
    check("unknown meeting raises NotFoundError", True)

print()
print(f"{passed} passed, {failed} failed")
sys.exit(1 if failed else 0)
