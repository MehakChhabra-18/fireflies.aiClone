"""Live AskFred check against the real Gemini API, on a temporary database copy.

Requires GEMINI_API_KEY in backend/.env. Never writes to meetly.db and never prints the key.

Checks
- A single-meeting question is answered and cites a real timestamp from that meeting.
- A question across all meetings is answered and names the meetings it draws from.
- A question the meetings cannot answer is reported as not_found (no invented facts).
- Every citation points at a real segment start in the meeting it names.

Usage (from backend/):  .\\.venv\\Scripts\\python.exe scripts\\askfred_live_check.py
"""

import os
import sys
import tempfile
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_ROOT))

TEMP_DB = Path(tempfile.gettempdir()) / "meetly_askfred_live_check.db"
if TEMP_DB.exists():
    TEMP_DB.unlink()
os.environ["DATABASE_URL"] = f"sqlite:///{TEMP_DB.as_posix()}"

from sqlalchemy import select  # noqa: E402

from app.core.config import settings  # noqa: E402
from app.database.migrations import apply_migrations  # noqa: E402
from app.database.seed import seed_database  # noqa: E402
from app.database.session import SessionLocal, init_db  # noqa: E402
from app.models import Meeting, TranscriptSegment  # noqa: E402
from app.schemas.askfred import AskFredRequest  # noqa: E402
from app.services.askfred_service import answer_question  # noqa: E402
from app.services.errors import AIGenerationError  # noqa: E402


def ask(question: str, meeting_id: str | None = None):
    db = SessionLocal()
    try:
        return answer_question(db, AskFredRequest(question=question, meetingId=meeting_id))
    finally:
        db.close()


def main() -> int:
    if not settings.gemini_api_key.strip():
        print("SKIPPED: GEMINI_API_KEY is not set in backend/.env or the environment.")
        return 2

    init_db()
    apply_migrations()
    seed_database()

    db = SessionLocal()
    meeting = db.scalar(select(Meeting).order_by(Meeting.starts_at.asc()).limit(1))
    meeting_id, meeting_title = meeting.id, meeting.title
    valid_starts = {
        (meeting_id, row.start_seconds)
        for row in db.scalars(select(TranscriptSegment).where(TranscriptSegment.meeting_id == meeting_id)).all()
    }
    all_starts = {
        (row.meeting_id, row.start_seconds)
        for row in db.scalars(select(TranscriptSegment)).all()
    }
    db.close()

    results: list[tuple[str, bool, str]] = []

    print(f"model: {settings.gemini_model}")
    try:
        single = ask("What did the team decide or commit to in this meeting?", meeting_id)
    except AIGenerationError as exc:
        print(f"FAILED single-meeting question: {exc.status_code} {exc.message}")
        return 1
    grounded = all((r.meeting_id, r.start_seconds) in valid_starts for r in single.references if r.start_seconds is not None)
    results.append(("single meeting answered", bool(single.answer.strip()), single.answer[:300]))
    results.append(("single meeting citations are real timestamps", grounded, f"{len(single.references)} reference(s)"))
    results.append(("single meeting scope and title", single.scope == "meeting" and all(r.meeting_title == meeting_title for r in single.references), single.basis))

    try:
        across = ask("Which meetings talked about payments or billing?")
    except AIGenerationError as exc:
        print(f"FAILED all-meetings question: {exc.status_code} {exc.message}")
        return 1
    across_grounded = all((r.meeting_id, r.start_seconds) in all_starts for r in across.references if r.start_seconds is not None)
    results.append(("all-meetings answered", bool(across.answer.strip()), across.answer[:300]))
    results.append(("all-meetings citations are real timestamps", across_grounded, f"{len(across.references)} reference(s)"))

    try:
        unknown = ask("What was the budget approved for the Mars colony project?")
    except AIGenerationError as exc:
        print(f"FAILED unanswerable question: {exc.status_code} {exc.message}")
        return 1
    results.append(("unanswerable question is not_found", unknown.basis == "not_found", f"basis={unknown.basis}"))

    failures = 0
    for label, ok, detail in results:
        print(f"{'PASS' if ok else 'FAIL'}  {label}")
        print(f"      {detail}")
        failures += 0 if ok else 1

    print()
    print("--- single-meeting answer (first 600 chars) ---")
    print(single.answer[:600])
    print("--- all-meetings answer (first 600 chars) ---")
    print(across.answer[:600])
    print()
    print(f"RESULT: {'PASS' if failures == 0 else 'FAIL'} ({len(results) - failures}/{len(results)} checks)")
    return 0 if failures == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
