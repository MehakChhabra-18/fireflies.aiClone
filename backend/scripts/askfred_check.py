"""Offline tests for AskFred: retrieval, grounding, citation validation and error handling.

Gemini is MOCKED for the answer-quality tests (canned replies). The error-path tests run the
real `app.services.gemini` client with a fake SDK surface that raises the errors being tested.
Nothing here calls the live API; see scripts/askfred_live_check.py for that.

Usage (from backend/):  .\\.venv\\Scripts\\python.exe scripts\\askfred_check.py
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

TEMP_DB = Path(tempfile.gettempdir()) / "meetly_askfred_check.db"
if TEMP_DB.exists():
    TEMP_DB.unlink()
os.environ["DATABASE_URL"] = f"sqlite:///{TEMP_DB.as_posix()}"
os.environ["GEMINI_API_KEY"] = "mocked-key-for-offline-tests"

from sqlalchemy import select  # noqa: E402

from app.core.config import settings  # noqa: E402
from app.database.migrations import apply_migrations  # noqa: E402
from app.database.seed import seed_database  # noqa: E402
from app.database.session import SessionLocal, init_db  # noqa: E402
from app.models import Meeting, Participant, TranscriptSegment  # noqa: E402
from app.schemas.askfred import AskFredRequest, AskFredTurnIn  # noqa: E402
from app.services import askfred_service, gemini  # noqa: E402
from app.services.errors import AIGenerationError  # noqa: E402
from app.services.meeting_service import NotFoundError  # noqa: E402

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


def expect_status(fn, status: int, label: str) -> None:
    try:
        fn()
    except AIGenerationError as exc:
        check(label, exc.status_code == status, f"(got {exc.status_code}: {exc.message})")
        return
    except NotFoundError:
        check(label, status == 404, "(NotFoundError)")
        return
    check(label, False, "(no error raised)")


def expect_local_fallback(fn, label: str) -> None:
    try:
        result = fn()
    except Exception as exc:  # noqa: BLE001 - this helper reports any unexpected failure
        check(label, False, f"(raised {type(exc).__name__}: {exc})")
        return
    check(
        label,
        result.model == askfred_service.LOCAL_ASKFRED_MODEL
        and (
            result.answer.startswith("Local extractive answer")
            or result.basis == "not_found"
        ),
        f"(model={result.model}, basis={result.basis})",
    )


init_db()
apply_migrations()
seed_database()

db = SessionLocal()
first_meeting = db.scalar(select(Meeting).order_by(Meeting.starts_at.asc()).limit(1))
first_id = first_meeting.id
first_title = first_meeting.title
valid_starts = [
    row.start_seconds
    for row in db.scalars(select(TranscriptSegment).where(TranscriptSegment.meeting_id == first_id)).all()
]
participant_emails = [p.email for p in db.scalars(select(Participant)).all()]
db.close()

captured: list[str] = []
canned: dict[str, object] = {}


def fake_generate(system_instruction: str, prompt: str, temperature: float = 0.2) -> str:
    captured.append(prompt)
    reply = canned.get("reply")
    if callable(reply):
        return reply(prompt)
    return str(reply)


askfred_service.generate_json = fake_generate  # type: ignore[assignment]


def ask(question: str, meeting_id: str | None = None, history: list[AskFredTurnIn] | None = None):
    db = SessionLocal()
    try:
        return askfred_service.answer_question(
            db,
            AskFredRequest(question=question, meetingId=meeting_id, history=history or []),
        )
    finally:
        db.close()


print("== request validation ==")
try:
    AskFredRequest(question="   ")
    check("blank question rejected", False)
except ValueError:
    check("blank question rejected", True)
try:
    AskFredRequest(question="x" * 1001)
    check("over-long question rejected", False)
except ValueError:
    check("over-long question rejected", True)
check("blank meeting id means all meetings", AskFredRequest(question="hi", meetingId="  ").meeting_id is None)

print("== single-meeting grounding ==")
cited_start = valid_starts[3]
canned["reply"] = lambda prompt: json.dumps(
    {
        "answer": "The team committed to the checkout work.",
        "basis": "explicit",
        "references": [
            {"meeting": "M1", "start_seconds": cited_start},
            {"meeting": "M1", "start_seconds": 999999},
            {"meeting": "M9", "start_seconds": cited_start},
        ],
    }
)
result = ask("What did the team commit to?", meeting_id=first_id)
check("single meeting: scope reported as meeting", result.scope == "meeting")
check("single meeting: answer returned", result.answer.startswith("The team committed"))
check("single meeting: grounded basis kept", result.basis == "explicit")
check("single meeting: prompt contains the real transcript with start_seconds", f"start_seconds={cited_start}" in captured[-1])
check("valid citation resolved to real timestamp and speaker", any(r.start_seconds == cited_start and r.speaker and r.end_seconds for r in result.references))
check("invented timestamp kept only as meeting-level reference", any(r.start_seconds is None and r.meeting_id == first_id for r in result.references))
check("unknown meeting label dropped", all(r.meeting_id == first_id for r in result.references))
check("references carry the real meeting title", all(r.meeting_title == first_title for r in result.references))
check("prompt excludes participant email addresses", not any(email in captured[-1] for email in participant_emails))
check("prompt has no database ids for meetings", first_id not in captured[-1])

print("== grounding downgrades ==")
canned["reply"] = json.dumps({"answer": "Probably a Friday deadline.", "basis": "explicit", "references": []})
result = ask("When is the deadline?", meeting_id=first_id)
check("explicit claim with no citation is downgraded to inferred", result.basis == "inferred")

canned["reply"] = json.dumps({"answer": "The meetings do not say.", "basis": "not_found", "references": [{"meeting": "M1", "start_seconds": cited_start}]})
result = ask("What is the moon made of?", meeting_id=first_id)
check("not_found answers carry no references", result.basis == "not_found" and result.references == [])

canned["reply"] = json.dumps({"answer": "Some answer.", "basis": "certainly", "references": []})
result = ask("Unknown basis value?", meeting_id=first_id)
check("unknown basis value falls back to inferred", result.basis == "inferred")

print("== multi-meeting scope ==")
canned["reply"] = lambda prompt: json.dumps(
    {
        "answer": f"Across meetings, the topic appears in M1 and M2.",
        "basis": "explicit",
        "references": [{"meeting": "M1", "start_seconds": None}, {"meeting": "M2", "start_seconds": None}],
    }
)
result = ask("Which meetings discussed payments?")
check("all scope reported", result.scope == "all")
check("multi-meeting prompt lists several labelled meetings", "M2:" in captured[-1] and "M1:" in captured[-1])
check("multi-meeting references name their own meeting", len({r.meeting_id for r in result.references}) == len(result.references) >= 1)

print("== conversation history ==")
ask("And what about the second one?", meeting_id=first_id, history=[AskFredTurnIn(role="user", content="Which meeting?"), AskFredTurnIn(role="assistant", content="The first one.")])
check("history is included as context only", "Previous conversation (context only" in captured[-1] and "The first one." in captured[-1])

print("== malformed model replies ==")
for label, reply in [
    ("non-JSON reply", "Sorry, here is my answer: yes."),
    ("JSON array instead of object", "[1, 2, 3]"),
    ("missing answer", json.dumps({"basis": "explicit"})),
    ("blank answer", json.dumps({"answer": "   ", "basis": "explicit"})),
    ("answer not a string", json.dumps({"answer": ["list"]})),
]:
    canned["reply"] = reply
    expect_status(lambda: ask("Question?", meeting_id=first_id), 502, f"{label} â†’ 502")

print("== no relevant context ==")
db = SessionLocal()
empty = Meeting(owner_id=first_meeting.owner_id, title="Empty meeting", starts_at=datetime(2026, 1, 1, 9, 0), duration_minutes=30, status="processed")
db.add(empty)
db.commit()
empty_id = empty.id
db.close()
captured.clear()
canned["reply"] = "should never be used"
result = ask("What was decided?", meeting_id=empty_id)
check("meeting with nothing to search answers without calling Gemini", not captured and result.basis == "not_found")

original_scope = askfred_service._scope
askfred_service._scope = lambda db, meeting_id: ("all", [])  # type: ignore[assignment]
calls_before = len(captured)
result = ask("Anything?")
askfred_service._scope = original_scope  # type: ignore[assignment]
check("no meetings at all answers without calling Gemini", len(captured) == calls_before and result.basis == "not_found")

print("== scope errors ==")
expect_status(lambda: ask("Anything?", meeting_id="does-not-exist"), 404, "invalid meeting id â†’ 404")

print("== real client error paths (fake SDK surface, no network) ==")


class _FakeModels:
    def __init__(self, error: Exception) -> None:
        self._error = error

    def generate_content(self, **_: object) -> object:
        raise self._error


class _FakeClient:
    error: Exception = RuntimeError("unset")

    def __init__(self, **_: object) -> None:
        self.models = _FakeModels(type(self).error)


class _FakeAPIError(Exception):
    def __init__(self, code: int, message: str) -> None:
        super().__init__(message)
        self.code = code


class _FakeGenai:
    Client = _FakeClient
    types = gemini.types


original_genai = gemini.genai
gemini.genai = _FakeGenai  # type: ignore[assignment]
real_generate = gemini.generate_json
askfred_service.generate_json = real_generate  # type: ignore[assignment]

# These cases assert the local fallback when Gemini fails. Disable Groq and
# VectorMind for this block so the test never depends on a live provider; the
# Gemini -> Groq -> VectorMind path is covered offline by
# scripts/ai_provider_check.py.
saved_groq_key = settings.groq_api_key
settings.groq_api_key = ""
saved_vectormind_key = settings.vectormind_api_key
settings.vectormind_api_key = ""

_FakeClient.error = TimeoutError("socket timed out")
expect_local_fallback(lambda: ask("Q?", meeting_id=first_id), "Gemini timeout -> local fallback")

_FakeClient.error = _FakeAPIError(400, "API key not valid. Please pass a valid API key.")
expect_local_fallback(lambda: ask("Q?", meeting_id=first_id), "invalid API key -> local fallback")
result = ask("Q?", meeting_id=first_id)
check("invalid key message does not echo the key", "AQ" not in result.answer)

_FakeClient.error = _FakeAPIError(404, "models/x is not found")
expect_local_fallback(lambda: ask("Q?", meeting_id=first_id), "unavailable model -> local fallback")

_FakeClient.error = _FakeAPIError(500, "internal")
expect_local_fallback(lambda: ask("Q?", meeting_id=first_id), "generic Gemini failure -> local fallback")

gemini.genai = original_genai  # type: ignore[assignment]

print("== missing API key ==")
saved_key = settings.gemini_api_key
settings.gemini_api_key = ""
expect_local_fallback(lambda: ask("Q?", meeting_id=first_id), "missing key -> local fallback")
settings.gemini_api_key = saved_key
settings.groq_api_key = saved_groq_key
settings.vectormind_api_key = saved_vectormind_key

print()
print(f"{passed} passed, {failed} failed")
sys.exit(1 if failed else 0)

