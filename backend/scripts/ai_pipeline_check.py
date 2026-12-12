"""Offline checks for the AI generation pipeline.

Runs against a throwaway SQLite file (never meetly.db). Gemini is replaced by
canned model output, so this verifies validation, persistence, duplicate
prevention and failure safety deterministically. It does NOT prove that the
live Gemini API works; see scripts/ai_live_check.py for that.

Usage (from backend/):  .\\.venv\\Scripts\\python.exe scripts\\ai_pipeline_check.py
"""

import json
import os
import sys
import tempfile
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
from app.models import ActionItem, Meeting, Summary, Topic, TranscriptSegment  # noqa: E402
from app.models.meeting import meeting_topics  # noqa: E402
from app.services import ai_service  # noqa: E402
from app.services.ai_service import AIGenerationError, parse_model_output  # noqa: E402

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


def expect_error(label: str, fn, status: int) -> None:
    try:
        fn()
    except AIGenerationError as exc:
        check(label, exc.status_code == status, f"(got {exc.status_code})")
        return
    check(label, False, "(no error raised)")


def counts(db) -> dict[str, int]:
    return {
        "action_items": db.scalar(select(func.count()).select_from(ActionItem)) or 0,
        "summaries": db.scalar(select(func.count()).select_from(Summary)) or 0,
        "topics": db.scalar(select(func.count()).select_from(Topic)) or 0,
        "links": db.scalar(select(func.count()).select_from(meeting_topics)) or 0,
    }


init_db()
apply_migrations()
seed_database()

db = SessionLocal()
meeting = db.scalar(select(Meeting).order_by(Meeting.starts_at).limit(1))
meeting_id = meeting.id
participants = sorted(meeting.participants, key=lambda p: p.name)
seeded_item_title = db.scalar(
    select(ActionItem.title).where(ActionItem.meeting_id == meeting_id).limit(1)
)
seeded_topic_name = meeting.topics[0].name
transcript_end = db.scalar(
    select(func.max(TranscriptSegment.end_seconds)).where(TranscriptSegment.meeting_id == meeting_id)
)
participant_name = participants[0].name
db.close()

print("== parsing and validation (no network) ==")
good = {
    "overview": "The team reviewed the sprint and agreed on next steps.",
    "decisions": ["Ship the invoice export this sprint"],
    "next_steps": ["Book legal office hours"],
    "action_items": [{"title": "Draft release note", "description": None, "assignee": None, "due_date": None}],
    "topics": [{"name": "Release", "description": "x", "start_seconds": 0, "end_seconds": 60}],
}
parsed = parse_model_output(json.dumps(good))
check("valid JSON parses", parsed.overview.startswith("The team"))
check("topic names are normalised to lowercase", parsed.topics[0].name == "release")

fenced = parse_model_output("```json\n" + json.dumps(good) + "\n```")
check("markdown-fenced JSON is accepted", fenced.decisions == good["decisions"])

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
                {"title": "Good task", "due_date": "2026-12-20"},
                {"title": "   "},
                "not an object",
                {"title": "Bad date", "due_date": "next Friday"},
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
check("invalid action items are dropped individually", [i.title for i in tolerant.action_items] == ["Good task", "Bad date"])
check("unparseable due date becomes null, item kept", tolerant.action_items[1].due_date is None)
check("valid due date is parsed", str(tolerant.action_items[0].due_date) == "2026-12-20")
check("backwards and negative chapters are dropped", [t.name for t in tolerant.topics] == ["ok"])

print("== title similarity (regeneration de-duplication) ==")
check("exact title matches", ai_service.names_match("Send the deck", "send the deck!"))
check("rephrased title with same words matches", ai_service.names_match("Send the deck to Priya", "Send the deck to Priya."))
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


first_run = {
    "overview": "First pass overview.",
    "decisions": ["Adopt the new plan"],
    "next_steps": ["Send the notes"],
    "action_items": [
        {"title": seeded_item_title.upper(), "description": "Filled from AI", "assignee": participant_name, "due_date": None},
        {"title": "Brand new task", "description": "Created by AI", "assignee": "Nobody Known", "due_date": "2026-12-22"},
        {"title": "Brand new task", "description": "duplicate in same output", "assignee": None, "due_date": None},
    ],
    "topics": [
        {"name": seeded_topic_name.upper(), "description": "Opening", "start_seconds": 0, "end_seconds": 120},
        {"name": "fresh chapter", "description": "Middle", "start_seconds": 120, "end_seconds": transcript_end + 500},
        {"name": "outside transcript", "description": "Ghost", "start_seconds": transcript_end + 10, "end_seconds": transcript_end + 90},
    ],
}


def fake_call(_prompt: str) -> str:
    calls.append(_prompt)
    return canned(first_run)


ai_service._call_gemini = fake_call

db = SessionLocal()
before = counts(db)
result = ai_service.generate_meeting_intelligence(db, meeting_id)
db.close()

check("model prompt contained the transcript with timestamps", "[t=" in calls[-1] and "Transcript:" in calls[-1])
check("summary content saved from overview", result.summary.content == "First pass overview.")
check("generated_by records the model id", result.summary.generated_by == ai_service._model_name())
check("decisions stored as bullet lines", result.summary.decisions == "- Adopt the new plan")
seeded_matches = [i for i in result.action_items if i.title.casefold() == seeded_item_title.casefold()]
check("seeded task matched by case-insensitive title, not duplicated", len(seeded_matches) == 1)
check("only the genuinely new title is added", result.stats.action_items_added == 1, str(result.stats))

assigned = [i for i in result.action_items if i.title == "Brand new task"]
check("unknown assignee stays null", len(assigned) == 1 and assigned[0].assignee_id is None)
check("valid due date saved", any(str(i.due_date) == "2026-12-22" for i in result.action_items if i.title == "Brand new task"))

valid_chapters = [t for t in result.topics if t.start_seconds is not None]
check("ghost chapter outside the transcript dropped", all(t.name != "outside transcript" for t in result.topics))
check(
    "chapter end clamped to transcript length",
    any(t.name == "fresh chapter" and t.end_seconds == transcript_end for t in valid_chapters),
)
check("chapters are returned in chronological order", [t.start_seconds for t in valid_chapters] == sorted(t.start_seconds for t in valid_chapters))

db = SessionLocal()
after_first = counts(db)
db.close()
check("summary count unchanged (updated in place, no duplicate)", after_first["summaries"] == before["summaries"], str(after_first))
check("new action items and links were written", after_first["action_items"] > before["action_items"] and after_first["links"] > before["links"])

second = ai_service.generate_meeting_intelligence(SessionLocal(), meeting_id)
db = SessionLocal()
after_second = counts(db)
db.close()
check("regeneration adds zero action items", second.stats.action_items_added == 0, str(second.stats))
check("regeneration adds zero topics", second.stats.topics_added == 0, str(second.stats))
check("row counts identical after regeneration", after_second == after_first, f"{after_first} vs {after_second}")
check("seeded action item still present exactly once", sum(1 for i in second.action_items if i.title.casefold() == seeded_item_title.casefold()) == 1)

shrunk = dict(first_run, topics=[{"name": "only topic", "description": None, "start_seconds": 0, "end_seconds": 30}])
ai_service._call_gemini = lambda _p: canned(shrunk)
third = ai_service.generate_meeting_intelligence(SessionLocal(), meeting_id)
stale_cleared = [t for t in third.topics if t.start_seconds is not None and t.name == "fresh chapter"]
check("chapter removed from new output loses timing, link kept", not stale_cleared)

ai_service._call_gemini = lambda _p: (_ for _ in ()).throw(AIGenerationError("simulated outage", 502))
before_fail = counts(SessionLocal())
expect_error("gemini failure surfaces as 502", lambda: ai_service.generate_meeting_intelligence(SessionLocal(), meeting_id), 502)
after_fail = counts(SessionLocal())
check("failed generation deletes nothing and writes nothing", before_fail == after_fail, f"{before_fail} vs {after_fail}")

ai_service._call_gemini = lambda _p: "{ this is not json"
expect_error("malformed model output surfaces as 502", lambda: ai_service.generate_meeting_intelligence(SessionLocal(), meeting_id), 502)

from app.services import NotFoundError  # noqa: E402

try:
    ai_service.generate_meeting_intelligence(SessionLocal(), "missing-id")
    check("unknown meeting raises NotFoundError", False)
except NotFoundError:
    check("unknown meeting raises NotFoundError", True)

print()
print(f"{passed} passed, {failed} failed")
sys.exit(1 if failed else 0)
