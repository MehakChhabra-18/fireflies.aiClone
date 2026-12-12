"""Offline tests for transcript import: parsers, validation, persistence and rollback.

Runs against a throwaway SQLite file (never meetly.db). No Gemini calls are made.

Usage (from backend/):  .\\.venv\\Scripts\\python.exe scripts\\phase4_import_check.py
"""

import os
import sys
import tempfile
from datetime import datetime
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_ROOT))

TEMP_DB = Path(tempfile.gettempdir()) / "meetly_phase4_import_check.db"
if TEMP_DB.exists():
    TEMP_DB.unlink()
os.environ["DATABASE_URL"] = f"sqlite:///{TEMP_DB.as_posix()}"

from sqlalchemy import func, select  # noqa: E402
from sqlalchemy.exc import OperationalError  # noqa: E402
from sqlalchemy.orm import Session  # noqa: E402

from app.database.migrations import apply_migrations  # noqa: E402
from app.database.seed import seed_database  # noqa: E402
from app.database.session import SessionLocal, init_db  # noqa: E402
from app.models import Meeting, Participant, Summary, TranscriptSegment  # noqa: E402
from app.schemas.transcript import ImportParticipantIn, TranscriptImportIn, TranscriptPreviewIn  # noqa: E402
from app.services import InvalidInputError  # noqa: E402
from app.services.transcript_import_service import (  # noqa: E402
    TranscriptImportError,
    import_transcript,
    preview_transcript,
)
from app.services.transcript_parser import TranscriptFormatError, parse_json, parse_txt, parse_vtt  # noqa: E402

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


def raises(fn, message_part: str | None = None) -> bool:
    try:
        fn()
    except (TranscriptFormatError, InvalidInputError) as exc:
        text = getattr(exc, "message", str(exc))
        return message_part is None or message_part.lower() in text.lower()
    return False


init_db()
apply_migrations()
seed_database()

TXT_ESTIMATED = """Priya Nair: Welcome everyone, let's review the sprint.
Daniel Okafor: Sounds good. The payments backlog is the main risk.
This line has no speaker label but belongs to Daniel's turn.
Elena Petrova: Agreed, we will ship the invoice export this sprint."""

TXT_ACTUAL = """[00:00:00] Priya Nair: Kickoff.
[00:00:20] Daniel Okafor: Status on payments?
[00:01:05] Priya Nair: Ship it on Friday."""

VTT = """WEBVTT

NOTE this is a comment that must be ignored

1
00:00:00.000 --> 00:00:04.500
<v Priya Nair>Welcome &amp; thanks for joining.</v>

2
00:00:04.500 --> 00:00:09.250
<v Daniel Okafor>Payments <b>backlog</b> is the risk.

3
00:00:09.250 --> 00:00:12.000
Elena Petrova: We ship the export this sprint.
"""

JSON_TIMED = """{"title": "Imported JSON", "segments": [
  {"speaker": "Priya Nair", "text": "Opening remarks.", "start": 0, "end": 12.5},
  {"speaker": "Daniel Okafor", "text": "Two blockers remain.", "start": 12.5, "end": 30}
]}"""

print("== TXT parsing ==")
estimated = parse_txt(TXT_ESTIMATED, target_seconds=600)
check("TXT: three speakers detected", estimated.speakers == ["Priya Nair", "Daniel Okafor", "Elena Petrova"], str(estimated.speakers))
check("TXT: unlabelled line kept inside Daniel's turn", "belongs to Daniel" in estimated.segments[1].text)
check("TXT: no text dropped (all words present)", all(word in " ".join(s.text for s in estimated.segments) for word in ["sprint", "backlog", "invoice", "belongs"]))
check("TXT: timing marked estimated when absent", estimated.timing == "estimated" and all(s.estimated for s in estimated.segments))
check("TXT: estimated timings are ordered and inside the meeting length", [s.start_seconds for s in estimated.segments] == sorted(s.start_seconds for s in estimated.segments) and estimated.duration_seconds <= 600)

actual = parse_txt(TXT_ACTUAL)
check("TXT: actual timestamps parsed", [s.start_seconds for s in actual.segments] == [0, 20, 65], str([s.start_seconds for s in actual.segments]))
check("TXT: actual timing mode and measured starts", actual.timing == "actual" and not actual.segments[0].estimated)
check("TXT: only the closing end is estimated", actual.segments[-1].estimated and not actual.segments[0].estimated)
check("TXT: mixed timestamps rejected", raises(lambda: parse_txt("[00:00:01] A: hi\nB: no time"), "timestamps"))
check("TXT: backwards timestamps rejected with line number", raises(lambda: parse_txt("[00:01:00] A: one\n[00:00:10] B: two"), "goes backwards"))
check("TXT: a bare bracketed line is kept as text, not dropped", parse_txt("[00:00:01]").segments[0].text == "[00:00:01]")

print("== WebVTT parsing ==")
vtt = parse_vtt(VTT)
check("VTT: three cues, NOTE block ignored", len(vtt.segments) == 3, str(len(vtt.segments)))
check("VTT: voice tag gives speaker", vtt.segments[0].speaker == "Priya Nair")
check("VTT: HTML tags stripped and entities decoded", vtt.segments[0].text == "Welcome & thanks for joining." and vtt.segments[1].text == "Payments backlog is the risk.", str([s.text for s in vtt.segments]))
check("VTT: 'Name: text' prefix used when no voice tag", vtt.segments[2].speaker == "Elena Petrova")
check("VTT: timestamps converted to seconds", (vtt.segments[1].start_seconds, vtt.segments[1].end_seconds) == (4, 10), str((vtt.segments[1].start_seconds, vtt.segments[1].end_seconds)))
check("VTT: timing mode actual", vtt.timing == "actual" and not any(s.estimated for s in vtt.segments))
check("VTT: missing WEBVTT header rejected", raises(lambda: parse_vtt("1\n00:00:00.000 --> 00:00:01.000\nhi"), "WEBVTT"))
check("VTT: malformed timing line rejected", raises(lambda: parse_vtt("WEBVTT\n\n00:00 --> nope\nhi"), "malformed timing"))
check("VTT: cue ending before it starts rejected", raises(lambda: parse_vtt("WEBVTT\n\n00:00:05.000 --> 00:00:01.000\nhi"), "ends before"))

print("== JSON parsing ==")
json_timed = parse_json(JSON_TIMED)
check("JSON: object with title and timed segments", json_timed.title == "Imported JSON" and json_timed.timing == "actual")
check("JSON: float seconds stored as whole seconds", (json_timed.segments[0].start_seconds, json_timed.segments[0].end_seconds) == (0, 13))
bare = parse_json('[{"speaker": "Priya Nair", "text": "Hello there."}]', target_seconds=60)
check("JSON: bare list accepted, timing estimated", bare.timing == "estimated" and bare.segments[0].estimated)
check("JSON: malformed JSON rejected with location", raises(lambda: parse_json('{"segments": [}'), "Malformed JSON"))
check("JSON: missing speaker rejected with field path", raises(lambda: parse_json('{"segments":[{"text":"hi"}]}'), "segments.0.speaker"))
check("JSON: end before start rejected", raises(lambda: parse_json('{"segments":[{"speaker":"A","text":"x","start":5,"end":2}]}'), "end must be greater"))
check("JSON: start without end rejected", raises(lambda: parse_json('{"segments":[{"speaker":"A","text":"x","start":5}]}'), "together"))
check("JSON: mixed timing rejected", raises(lambda: parse_json('{"segments":[{"speaker":"A","text":"x","start":1,"end":2},{"speaker":"B","text":"y"}]}'), "every segment"))
check("JSON: empty segment list rejected", raises(lambda: parse_json('{"segments": []}')))
check("JSON: unsupported top-level type rejected", raises(lambda: parse_json('"just a string"'), "object"))

print("== entry point ==")
check("empty transcript rejected", raises(lambda: preview_transcript(TranscriptPreviewIn(content="   \n  ")), "empty"))
preview = preview_transcript(TranscriptPreviewIn(content=VTT))
check("preview detects WebVTT automatically", preview.format == "vtt" and preview.segment_count == 3)
check("preview returns speakers and first segments", preview.speakers[:2] == ["Priya Nair", "Daniel Okafor"] and len(preview.segments) == 3)

print("== persistence ==")
db = SessionLocal()
before = {
    "meetings": db.scalar(select(func.count()).select_from(Meeting)),
    "segments": db.scalar(select(func.count()).select_from(TranscriptSegment)),
    "participants": db.scalar(select(func.count()).select_from(Participant)),
    "summaries": db.scalar(select(func.count()).select_from(Summary)),
}
existing_priya = db.scalar(select(Participant).where(Participant.name == "Priya Nair"))
existing_priya_id = existing_priya.id if existing_priya else None
db.close()

payload = TranscriptImportIn(
    title="Imported sprint review",
    starts_at=datetime(2026, 12, 14, 10, 0),
    participants=[
        ImportParticipantIn(name="Priya Nair"),
        ImportParticipantIn(name="priya nair"),
        ImportParticipantIn(name="New Person", email="New.Person@Example.com"),
    ],
    format="txt",
    content=TXT_ESTIMATED,
)
db = SessionLocal()
result = import_transcript(db, payload)
db.close()

check("import returns the created meeting", result.meeting.title == "Imported sprint review")
check("duplicate participant merged with a warning", any("Duplicate participant" in w for w in result.import_summary.warnings))
check("existing participant reused by name", result.import_summary.participants_reused >= 1)
check("new participant created for the requested email", result.import_summary.participants_created >= 1)
if existing_priya_id:
    db = SessionLocal()
    priya_count = db.scalar(select(func.count()).select_from(Participant).where(func.lower(Participant.name) == "priya nair"))
    db.close()
    check("no duplicate participant row created for Priya", priya_count == 1, str(priya_count))

db = SessionLocal()
stored = db.get(Meeting, result.meeting.id)
segment_rows = list(db.scalars(select(TranscriptSegment).where(TranscriptSegment.meeting_id == stored.id).order_by(TranscriptSegment.sequence)).all())
check("all parsed turns persisted", len(segment_rows) == 3, str(len(segment_rows)))
check("estimated flag persisted per segment", all(row.timestamps_estimated for row in segment_rows))
check("segments linked to participants", all(row.participant_id is not None for row in segment_rows))
check("no summary created on import", db.scalar(select(func.count()).select_from(Summary).where(Summary.meeting_id == stored.id)) == 0)
check("requested email stored lowercase", any(p.email == "new.person@example.com" for p in stored.participants))
db.close()

print("== rollback ==")
db = SessionLocal()
snapshot_before = {
    "meetings": db.scalar(select(func.count()).select_from(Meeting)),
    "segments": db.scalar(select(func.count()).select_from(TranscriptSegment)),
    "participants": db.scalar(select(func.count()).select_from(Participant)),
}
db.close()

original_commit = Session.commit


def failing_commit(self: Session) -> None:
    raise OperationalError("simulated failure", None, Exception("disk I/O error"))


Session.commit = failing_commit  # type: ignore[method-assign]
rollback_payload = TranscriptImportIn(
    title="Should not be saved",
    starts_at=datetime(2026, 12, 15, 9, 0),
    participants=[ImportParticipantIn(name="Rollback Person")],
    format="txt",
    content=TXT_ESTIMATED,
)
db = SessionLocal()
rolled_back = False
try:
    import_transcript(db, rollback_payload)
except TranscriptImportError:
    rolled_back = True
finally:
    db.close()
    Session.commit = original_commit  # type: ignore[method-assign]

check("failed import raises a clean import error", rolled_back)
db = SessionLocal()
snapshot_after = {
    "meetings": db.scalar(select(func.count()).select_from(Meeting)),
    "segments": db.scalar(select(func.count()).select_from(TranscriptSegment)),
    "participants": db.scalar(select(func.count()).select_from(Participant)),
}
no_draft = db.scalar(select(func.count()).select_from(Meeting).where(Meeting.title == "Should not be saved")) == 0
db.close()
check("rollback leaves meetings, segments and participants unchanged", snapshot_before == snapshot_after, f"{snapshot_before} vs {snapshot_after}")
check("rolled-back meeting does not exist", no_draft)

print("== validation through the request model ==")
try:
    TranscriptImportIn(title="   ", starts_at=datetime(2026, 1, 1), content="x")
    check("blank title rejected", False)
except ValueError:
    check("blank title rejected", True)
try:
    TranscriptImportIn(starts_at=datetime(2026, 1, 1), content="x")  # type: ignore[call-arg]
    check("missing title rejected", False)
except ValueError:
    check("missing title rejected", True)

print()
print(f"{passed} passed, {failed} failed")
sys.exit(1 if failed else 0)
