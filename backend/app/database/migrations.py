"""Additive schema migrations for SQLite databases created by earlier phases.

``create_all()`` only creates missing tables; it never alters existing ones.
Each entry below adds one column that a newer model expects, and only when the
column is absent. Existing rows (including the seeded library) are untouched.
"""

import logging

from sqlalchemy import text

from app.database.session import engine

logger = logging.getLogger(__name__)

# (table, column, SQLite type). Append new entries; never edit shipped ones.
ADDITIVE_COLUMNS: tuple[tuple[str, str, str], ...] = (
    ("meeting_topics", "description", "TEXT"),
    ("meeting_topics", "start_seconds", "INTEGER"),
    ("meeting_topics", "end_seconds", "INTEGER"),
    ("summaries", "generated_by", "VARCHAR(80)"),
    ("summaries", "key_points", "TEXT"),
    ("transcript_segments", "timestamps_estimated", "BOOLEAN NOT NULL DEFAULT 0"),
    ("meetings", "audio_filename", "VARCHAR(120)"),
    ("meetings", "audio_original_name", "VARCHAR(255)"),
    ("meetings", "audio_content_type", "VARCHAR(80)"),
    ("meetings", "audio_size_bytes", "INTEGER"),
    ("meetings", "audio_updated_at", "DATETIME"),
    ("meetings", "audio_duration_seconds", "FLOAT"),
    ("meetings", "transcription_status", "VARCHAR(20)"),
    ("meetings", "transcription_provider", "VARCHAR(80)"),
    ("meetings", "transcription_language", "VARCHAR(20)"),
    ("meetings", "transcription_error", "TEXT"),
    ("meetings", "summary_status", "VARCHAR(20)"),
    ("meetings", "summary_error", "TEXT"),
    ("meetings", "processing_error_stage", "VARCHAR(20)"),
    ("meetings", "processing_attempts", "INTEGER NOT NULL DEFAULT 0"),
    ("meetings", "processing_started_at", "DATETIME"),
    ("meetings", "processing_completed_at", "DATETIME"),
)


def apply_migrations() -> list[str]:
    """Add any missing columns. Returns the ``table.column`` names added."""

    added: list[str] = []
    with engine.begin() as connection:
        for table, column, column_type in ADDITIVE_COLUMNS:
            existing = {
                row[1]
                for row in connection.execute(text(f"PRAGMA table_info({table})"))
            }
            if column in existing:
                continue
            connection.execute(text(f"ALTER TABLE {table} ADD COLUMN {column} {column_type}"))
            added.append(f"{table}.{column}")
            logger.info("Migration: added column %s.%s", table, column)
        _rebrand_legacy_emails(connection)
        _create_annotation_table(connection)
        _create_notebook_tables(connection)
    return added


def _create_notebook_tables(connection) -> None:
    """Create notebook tables on older databases without touching existing rows."""

    from app.models.note import Note, Tag, note_tags

    Tag.__table__.create(bind=connection, checkfirst=True)
    Note.__table__.create(bind=connection, checkfirst=True)
    note_tags.create(bind=connection, checkfirst=True)


def _create_annotation_table(connection) -> None:
    """Create the annotation table on older databases.

    ``create_all()`` already creates missing tables on startup; this keeps the
    migration module explicit and idempotent for already-running databases.
    """

    from app.models.meeting import TranscriptAnnotation

    TranscriptAnnotation.__table__.create(bind=connection, checkfirst=True)


LEGACY_USER_EMAIL = "mehak@meetly.app"
CURRENT_USER_EMAIL = "mehak@firefliesclone.app"
LEGACY_DOMAINS = ("@meetly.io", "@meetly.app")
NEW_DOMAIN = "@firefliesclone.app"


def _rebrand_legacy_emails(connection) -> None:
    """One-time, idempotent rename of demo identity emails from the old brand.

    Only rows still using a legacy domain are touched, and a target address that
    already exists is left alone (no unique-constraint churn).
    """

    user_emails = {
        row[0] for row in connection.execute(text("SELECT email FROM users"))
    }
    if LEGACY_USER_EMAIL in user_emails and CURRENT_USER_EMAIL not in user_emails:
        connection.execute(
            text("UPDATE users SET email = :new WHERE email = :old"),
            {"new": CURRENT_USER_EMAIL, "old": LEGACY_USER_EMAIL},
        )
        logger.info("Migration: renamed the default owner email")

    rows = connection.execute(
        text("SELECT id, email FROM participants WHERE email LIKE '%@meetly.io' OR email LIKE '%@meetly.app'")
    ).all()
    for participant_id, email in rows:
        replacement = email
        for domain in LEGACY_DOMAINS:
            replacement = replacement.replace(domain, NEW_DOMAIN)
        if replacement == email:
            continue
        taken = connection.execute(
            text("SELECT 1 FROM participants WHERE email = :email"), {"email": replacement}
        ).first()
        if taken:
            continue
        connection.execute(
            text("UPDATE participants SET email = :new WHERE id = :id"),
            {"new": replacement, "id": participant_id},
        )
        logger.info("Migration: rebranded a participant email")
