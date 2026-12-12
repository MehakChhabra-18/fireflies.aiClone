"""Live Gemini check: real API call, run against a throwaway database copy.

Requires GEMINI_API_KEY (read from backend/.env or the environment). Writes only
to a temporary SQLite file, so the demo library in meetly.db is never modified.

Usage (from backend/):  .\\.venv\\Scripts\\python.exe scripts\\ai_live_check.py
"""

import os
import sys
import tempfile
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_ROOT))

TEMP_DB = Path(tempfile.gettempdir()) / "meetly_ai_live_check.db"
if TEMP_DB.exists():
    TEMP_DB.unlink()
os.environ["DATABASE_URL"] = f"sqlite:///{TEMP_DB.as_posix()}"

from sqlalchemy import func, select  # noqa: E402

from app.core.config import settings  # noqa: E402
from app.database.migrations import apply_migrations  # noqa: E402
from app.database.seed import seed_database  # noqa: E402
from app.database.session import SessionLocal, init_db  # noqa: E402
from app.models import ActionItem, Meeting, Summary  # noqa: E402
from app.services.ai_service import AIGenerationError, generate_meeting_intelligence, names_match  # noqa: E402


def main() -> int:
    if not settings.gemini_api_key.strip():
        print("SKIPPED: GEMINI_API_KEY is not set in backend/.env or the environment.")
        return 2

    init_db()
    apply_migrations()
    seed_database()

    db = SessionLocal()
    meeting_id = db.scalar(select(Meeting.id).order_by(Meeting.starts_at).limit(1))
    db.close()

    try:
        first = generate_meeting_intelligence(SessionLocal(), meeting_id)
    except AIGenerationError as exc:
        print(f"FAILED: {exc.status_code} {exc.message}")
        return 1

    print(f"model: {first.summary.generated_by}")
    print(f"overview: {first.summary.content[:200]}")
    print(f"action items: {len(first.action_items)}  topics: {len(first.topics)}")
    print(f"first run stats: {first.stats.model_dump()}")

    db = SessionLocal()
    first_task = db.scalars(
        select(ActionItem).where(ActionItem.meeting_id == meeting_id).order_by(ActionItem.position)
    ).first()
    edited_id = first_task.id if first_task else None
    if first_task is not None:
        first_task.status = "in_progress"
        first_task.description = "USER EDIT: kept across regeneration"
        db.commit()
    db.close()

    try:
        second = generate_meeting_intelligence(SessionLocal(), meeting_id)
    except AIGenerationError as exc:
        print(f"FAILED on regeneration: {exc.status_code} {exc.message}")
        return 1

    db = SessionLocal()
    edited_after = db.get(ActionItem, edited_id) if edited_id else None
    user_edit_kept = (
        edited_after is not None
        and edited_after.status == "in_progress"
        and edited_after.description == "USER EDIT: kept across regeneration"
    )
    items = list(db.scalars(select(ActionItem).where(ActionItem.meeting_id == meeting_id)).all())
    topics = list(meeting_topic_names(db, meeting_id))
    db.close()
    print(f"user-edited task preserved after regeneration: {user_edit_kept}")
    summary_rows = db.scalar(select(func.count()).select_from(Summary).where(Summary.meeting_id == meeting_id))
    db.close()

    duplicate_tasks = near_duplicate_pairs([item.title for item in items])
    duplicate_topics = near_duplicate_pairs(topics)

    print(f"second run stats: {second.stats.model_dump()}")
    print(f"rows after regeneration: action_items={len(items)} topics={len(topics)} summaries={summary_rows}")
    print(f"near-duplicate task pairs: {duplicate_tasks}")
    print(f"near-duplicate topic pairs: {duplicate_topics}")
    ok = (
        not duplicate_tasks
        and not duplicate_topics
        and summary_rows == 1
        and user_edit_kept
    )
    print("PASS: regeneration kept user edits and produced no duplicates" if ok else "FAIL: see details above")
    return 0 if ok else 1


def meeting_topic_names(db, meeting_id: str) -> list[str]:
    from app.models import Topic
    from app.models.meeting import meeting_topics

    return list(
        db.scalars(
            select(Topic.name)
            .join(meeting_topics, meeting_topics.c.topic_id == Topic.id)
            .where(meeting_topics.c.meeting_id == meeting_id)
        ).all()
    )


def near_duplicate_pairs(values: list[str]) -> list[tuple[str, str]]:
    return [
        (first, second)
        for index, first in enumerate(values)
        for second in values[index + 1 :]
        if names_match(first, second)
    ]


if __name__ == "__main__":
    sys.exit(main())
