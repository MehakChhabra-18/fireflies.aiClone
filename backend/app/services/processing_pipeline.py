"""Durable background pipeline: audio upload → transcription → AI summary.

SQLite is the queue. A single daemon worker thread (started in FastAPI's
lifespan) polls for meetings whose pipeline state is pending and claims each
job with an atomic conditional UPDATE. This is deliberately simple: no Redis,
Celery or broker is required for the single-process deployment this app uses.

States persisted on ``Meeting``:
- transcription_status: pending → processing → completed | failed
- summary_status:       pending → processing → completed | failed

Crash recovery on startup puts interrupted ``processing`` jobs back to
``pending`` (transcription) or ``pending`` summary work. Stale jobs are also
guarded by the audio filename snapshot: if the recording is replaced or
removed while a job runs, its result is discarded instead of overwriting the
newer recording's transcript.
"""

from __future__ import annotations

import logging
import math
import threading

from sqlalchemy import and_, delete, func, or_, select, update
from sqlalchemy.orm import Session

from app.core.config import settings
from app.database.session import SessionLocal
from app.models import (
    ActionItem,
    Meeting,
    Summary,
    TranscriptSegment,
    meeting_topics,
)
from app.models.types import utcnow
from app.services import ai_service, audio_service, transcription_service
from app.services.errors import AIGenerationError
from app.services.transcription_service import (
    UNKNOWN_SPEAKER,
    TranscriptionError,
    TranscriptionResult,
)

logger = logging.getLogger(__name__)

_STOP = threading.Event()
_WAKE = threading.Event()
_WORKER: threading.Thread | None = None
_WORKER_LOCK = threading.Lock()


class PipelineConflictError(Exception):
    """The requested pipeline transition conflicts with the current state (409)."""

    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.message = message


# ---------------------------------------------------------------------------
# Queue helpers
# ---------------------------------------------------------------------------


def _clear_pipeline_fields(meeting: Meeting) -> None:
    meeting.transcription_status = None
    meeting.transcription_provider = None
    meeting.transcription_language = None
    meeting.transcription_error = None
    meeting.summary_status = None
    meeting.summary_error = None
    meeting.processing_error_stage = None
    meeting.processing_attempts = 0
    meeting.processing_started_at = None
    meeting.processing_completed_at = None


def enqueue_meeting_pipeline(
    db: Session,
    meeting: Meeting,
    *,
    auto_transcribe: bool = True,
) -> None:
    """Mark a meeting (whose audio is already saved) for background processing."""

    if not auto_transcribe or not settings.auto_transcribe_uploads:
        meeting.status = "processed"
        _clear_pipeline_fields(meeting)
        db.commit()
        return

    meeting.status = "processing"
    meeting.transcription_status = "pending"
    meeting.transcription_provider = None
    meeting.transcription_language = None
    meeting.transcription_error = None
    meeting.summary_status = "pending"
    meeting.summary_error = None
    meeting.processing_error_stage = None
    meeting.processing_attempts = 0
    meeting.processing_started_at = None
    meeting.processing_completed_at = None
    db.commit()
    wake_worker()
    logger.info("Queued transcription pipeline for meeting %s", meeting.id)


def retry_meeting_pipeline(db: Session, meeting_id: str) -> Meeting:
    """Re-queue a failed job without duplicating an in-flight request."""

    meeting = db.get(Meeting, meeting_id)
    if meeting is None:
        from app.services.meeting_service import NotFoundError

        raise NotFoundError("Meeting not found")

    stage = _stage_for(meeting)
    if meeting.status == "processing" or stage in {
        "uploaded",
        "processing",
        "transcribed",
        "summarizing",
    }:
        raise PipelineConflictError("Transcription is already in progress for this meeting.")
    if meeting.status != "failed":
        raise PipelineConflictError(
            "Only a failed transcription or summary can be retried. "
            "Attach or replace the recording to run it again."
        )

    path = audio_service.path_for_meeting(meeting)
    if path is None:
        from app.services.meeting_service import InvalidInputError

        raise InvalidInputError("This meeting has no recording available to transcribe.")

    has_transcript = bool(
        db.scalar(
            select(func.count())
            .select_from(TranscriptSegment)
            .where(TranscriptSegment.meeting_id == meeting.id)
        )
    )
    if (
        meeting.transcription_status == "completed"
        and has_transcript
        and meeting.summary_status == "failed"
    ):
        # Transcription already succeeded; only the summary needs another run.
        meeting.status = "processing"
        meeting.summary_status = "pending"
        meeting.summary_error = None
        meeting.processing_error_stage = None
        meeting.processing_completed_at = None
        logger.info("Queued summary retry for meeting %s", meeting.id)
    else:
        meeting.status = "processing"
        meeting.transcription_status = "pending"
        meeting.transcription_provider = None
        meeting.transcription_language = None
        meeting.transcription_error = None
        meeting.summary_status = "pending"
        meeting.summary_error = None
        meeting.processing_error_stage = None
        meeting.processing_attempts = 0
        meeting.processing_started_at = None
        meeting.processing_completed_at = None
        logger.info("Queued full pipeline retry for meeting %s", meeting.id)

    db.commit()
    wake_worker()
    return meeting


def _stage_for(meeting: Meeting) -> str | None:
    from app.services.meeting_service import processing_stage_for

    return processing_stage_for(meeting)


# ---------------------------------------------------------------------------
# Worker lifecycle
# ---------------------------------------------------------------------------


def wake_worker() -> None:
    _WAKE.set()


def start_processing_worker() -> None:
    """Start the single background worker and recover interrupted jobs."""

    global _WORKER
    with _WORKER_LOCK:
        if _WORKER is not None and _WORKER.is_alive():
            return
        recover_interrupted_jobs()
        _STOP.clear()
        _WAKE.clear()
        _WORKER = threading.Thread(
            target=_worker_loop,
            name="meetly-transcription-worker",
            daemon=True,
        )
        _WORKER.start()
        logger.info("Transcription background worker started")


def stop_processing_worker(timeout: float = 5.0) -> None:
    global _WORKER
    _STOP.set()
    _WAKE.set()
    worker = _WORKER
    if worker is not None:
        worker.join(timeout=timeout)
        if worker.is_alive():
            logger.warning("Transcription worker did not stop within %.1fs", timeout)
    _WORKER = None


def recover_interrupted_jobs() -> int:
    """Reset jobs that were mid-flight when the previous process exited."""

    recovered = 0
    db = SessionLocal()
    try:
        transcription_reset = db.execute(
            update(Meeting)
            .where(
                Meeting.transcription_status == "processing",
                Meeting.audio_filename.is_not(None),
            )
            .values(
                transcription_status="pending",
                summary_status="pending",
                status="processing",
                transcription_error=None,
                summary_error=None,
                processing_error_stage=None,
                processing_completed_at=None,
            )
        ).rowcount or 0
        summary_reset = db.execute(
            update(Meeting)
            .where(
                Meeting.transcription_status == "completed",
                Meeting.summary_status == "processing",
                Meeting.audio_filename.is_not(None),
            )
            .values(
                summary_status="pending",
                status="processing",
                summary_error=None,
                processing_error_stage=None,
                processing_completed_at=None,
            )
        ).rowcount or 0
        db.commit()
        recovered = transcription_reset + summary_reset
        if recovered:
            logger.info("Recovered %d interrupted transcription/summary job(s)", recovered)
    except Exception:
        db.rollback()
        logger.exception("Could not recover interrupted transcription jobs")
    finally:
        db.close()
    return recovered


def _worker_loop() -> None:
    poll = max(0.2, float(settings.processing_poll_seconds))
    while not _STOP.is_set():
        processed = False
        try:
            processed = process_next_pending_job()
        except Exception:  # noqa: BLE001 - keep the worker alive, never swallow silently
            logger.exception("Unexpected error in transcription worker loop")
        if processed:
            continue
        _WAKE.wait(timeout=poll)
        _WAKE.clear()


# ---------------------------------------------------------------------------
# Job execution
# ---------------------------------------------------------------------------


def process_next_pending_job() -> bool:
    """Claim and execute one pending transcription or summary job.

    Returns True when work was attempted. Exposed for tests and the worker loop.
    """

    candidate_id = _next_candidate_id()
    if candidate_id is None:
        return False

    db = SessionLocal()
    try:
        meeting = db.get(Meeting, candidate_id)
        if meeting is None:
            return False
        if meeting.transcription_status == "pending":
            return _run_transcription_job(db, meeting)
        if (
            meeting.transcription_status == "completed"
            and meeting.summary_status == "pending"
            and meeting.status == "processing"
        ):
            return _run_summary_job(db, meeting)
        return False
    finally:
        db.close()


def _next_candidate_id() -> str | None:
    db = SessionLocal()
    try:
        row = db.scalar(
            select(Meeting.id)
            .where(
                Meeting.status == "processing",
                Meeting.audio_filename.is_not(None),
                or_(
                    Meeting.transcription_status == "pending",
                    and_(
                        Meeting.transcription_status == "completed",
                        Meeting.summary_status == "pending",
                    ),
                ),
            )
            .order_by(Meeting.created_at.asc())
            .limit(1)
        )
        return row
    finally:
        db.close()


def _claim_job(db: Session, meeting_id: str, *, kind: str) -> bool:
    now = utcnow()
    if kind == "transcription":
        result = db.execute(
            update(Meeting)
            .where(
                Meeting.id == meeting_id,
                Meeting.status == "processing",
                Meeting.transcription_status == "pending",
                Meeting.audio_filename.is_not(None),
            )
            .values(
                transcription_status="processing",
                summary_status="pending",
                transcription_error=None,
                summary_error=None,
                processing_error_stage=None,
                processing_completed_at=None,
                processing_started_at=func.coalesce(Meeting.processing_started_at, now),
                processing_attempts=func.coalesce(Meeting.processing_attempts, 0) + 1,
            )
        )
    else:
        result = db.execute(
            update(Meeting)
            .where(
                Meeting.id == meeting_id,
                Meeting.status == "processing",
                Meeting.transcription_status == "completed",
                Meeting.summary_status == "pending",
            )
            .values(
                summary_status="processing",
                summary_error=None,
                processing_error_stage=None,
                processing_completed_at=None,
            )
        )
    db.commit()
    return (result.rowcount or 0) == 1


def _run_transcription_job(db: Session, meeting: Meeting) -> bool:
    meeting_id = meeting.id
    if not _claim_job(db, meeting_id, kind="transcription"):
        return False
    db.expire_all()
    claimed = db.get(Meeting, meeting_id)
    if claimed is None:
        return True
    audio_filename = claimed.audio_filename
    audio_path = audio_service.path_for_meeting(claimed)
    attempts = claimed.processing_attempts or 0
    logger.info(
        "Transcription started for meeting %s (attempt=%d, provider=%s, file=%s)",
        meeting_id,
        attempts,
        transcription_service.provider_label(),
        claimed.audio_original_name or "audio",
    )

    if audio_path is None:
        _mark_transcription_failed(
            meeting_id,
            audio_filename,
            "The recording file is missing on disk. Attach it again and retry.",
        )
        return True

    try:
        result = transcription_service.transcribe_audio_file(audio_path)
    except TranscriptionError as exc:
        logger.warning("Transcription failed for meeting %s: %s", meeting_id, exc.message)
        _mark_transcription_failed(meeting_id, audio_filename, exc.message)
        return True
    except Exception as exc:  # noqa: BLE001 - normalize unexpected provider/runtime errors
        logger.exception("Unexpected transcription error for meeting %s", meeting_id)
        _mark_transcription_failed(
            meeting_id,
            audio_filename,
            "Transcription failed because of an unexpected server error. Please retry.",
        )
        _ = exc
        return True

    saved = _save_transcription(meeting_id, audio_filename, result)
    if not saved:
        logger.info(
            "Discarded transcription result for meeting %s because its recording changed",
            meeting_id,
        )
        return True

    logger.info(
        "Transcription completed for meeting %s (provider=%s, segments=%d, duration=%.1fs)",
        meeting_id,
        result.provider,
        len(result.segments),
        result.duration_seconds or 0.0,
    )
    return True


def _to_transcript_rows(
    meeting_id: str, result: TranscriptionResult
) -> list[TranscriptSegment]:
    rows: list[TranscriptSegment] = []
    ordered = sorted(result.segments, key=lambda item: (item.start, item.end))
    for segment in ordered:
        text = " ".join(segment.text.split()).strip()
        if not text:
            continue
        start = max(0, int(round(segment.start)))
        end = max(start + 1, int(round(segment.end)))
        speaker = (segment.speaker or UNKNOWN_SPEAKER).strip()[:120] or UNKNOWN_SPEAKER
        rows.append(
            TranscriptSegment(
                meeting_id=meeting_id,
                sequence=len(rows) + 1,
                speaker_name=speaker,
                participant_id=None,
                start_seconds=start,
                end_seconds=end,
                text=text,
                timestamps_estimated=False,
            )
        )
    return rows


def _save_transcription(
    meeting_id: str, audio_filename: str | None, result: TranscriptionResult
) -> bool:
    """Replace transcript segments transactionally if the recording is unchanged."""

    rows = _to_transcript_rows(meeting_id, result)
    if not rows:
        _mark_transcription_failed(
            meeting_id,
            audio_filename,
            "No speech was detected in the recording, so no transcript was created.",
        )
        return False

    db = SessionLocal()
    try:
        meeting = db.get(Meeting, meeting_id)
        if (
            meeting is None
            or meeting.audio_filename != audio_filename
            or meeting.transcription_status != "processing"
        ):
            db.rollback()
            return False

        had_transcript = bool(
            db.scalar(
                select(func.count())
                .select_from(TranscriptSegment)
                .where(TranscriptSegment.meeting_id == meeting_id)
            )
        )
        # Deleting segments cascades their annotations (FK ON DELETE CASCADE).
        db.execute(delete(TranscriptSegment).where(TranscriptSegment.meeting_id == meeting_id))

        if had_transcript:
            # Replacing an existing transcript means the old intelligence is
            # stale. Clear it so the worker regenerates from the new transcript.
            db.execute(delete(Summary).where(Summary.meeting_id == meeting_id))
            db.execute(delete(ActionItem).where(ActionItem.meeting_id == meeting_id))
            db.execute(
                delete(meeting_topics).where(meeting_topics.c.meeting_id == meeting_id)
            )

        db.add_all(rows)
        duration = result.duration_seconds
        if duration is not None and duration > 0:
            meeting.audio_duration_seconds = duration
            meeting.duration_minutes = max(1, math.ceil(duration / 60))
        meeting.transcription_status = "completed"
        meeting.transcription_provider = result.provider[:80]
        meeting.transcription_language = (result.language or "")[:20] or None
        meeting.transcription_error = None
        meeting.summary_status = "pending"
        meeting.summary_error = None
        meeting.processing_error_stage = None
        db.commit()
        return True
    except Exception:
        db.rollback()
        logger.exception("Could not save transcription for meeting %s", meeting_id)
        _mark_transcription_failed(
            meeting_id,
            audio_filename,
            "The transcript could not be saved. Existing data was left unchanged.",
        )
        return False
    finally:
        db.close()


def _mark_transcription_failed(
    meeting_id: str, audio_filename: str | None, message: str
) -> None:
    db = SessionLocal()
    try:
        meeting = db.get(Meeting, meeting_id)
        if (
            meeting is None
            or meeting.transcription_status != "processing"
            or meeting.audio_filename != audio_filename
        ):
            return
        meeting.transcription_status = "failed"
        meeting.transcription_error = message[:1000]
        meeting.summary_status = None
        meeting.summary_error = None
        meeting.processing_error_stage = "transcription"
        meeting.status = "failed"
        meeting.processing_completed_at = utcnow()
        db.commit()
    except Exception:
        db.rollback()
        logger.exception("Could not record transcription failure for meeting %s", meeting_id)
    finally:
        db.close()


def _run_summary_job(db: Session, meeting: Meeting) -> bool:
    meeting_id = meeting.id
    if not _claim_job(db, meeting_id, kind="summary"):
        return False
    db.expire_all()
    claimed = db.get(Meeting, meeting_id)
    if claimed is None:
        return True
    audio_filename = claimed.audio_filename
    logger.info("AI summary generation started for transcribed meeting %s", meeting_id)

    has_segments = bool(
        db.scalar(
            select(func.count())
            .select_from(TranscriptSegment)
            .where(TranscriptSegment.meeting_id == meeting_id)
        )
    )
    if not has_segments:
        _mark_summary_failed(
            meeting_id,
            audio_filename,
            "The transcript is empty, so a summary could not be generated.",
        )
        return True

    try:
        ai_service.generate_meeting_intelligence(db, meeting_id)
    except AIGenerationError as exc:
        logger.warning("Summary generation failed for meeting %s: %s", meeting_id, exc.message)
        _mark_summary_failed(meeting_id, audio_filename, exc.message)
        return True
    except Exception:  # noqa: BLE001 - keep the worker alive and persist failure
        logger.exception("Unexpected summary error for meeting %s", meeting_id)
        _mark_summary_failed(
            meeting_id,
            audio_filename,
            "AI summary generation failed because of an unexpected server error. Please retry.",
        )
        return True

    db.expire_all()
    meeting = db.get(Meeting, meeting_id)
    if (
        meeting is None
        or meeting.audio_filename != audio_filename
        or meeting.transcription_status != "completed"
        or meeting.summary_status != "processing"
    ):
        logger.info(
            "Discarded summary result for meeting %s because the recording changed",
            meeting_id,
        )
        return True

    meeting.summary_status = "completed"
    meeting.summary_error = None
    meeting.processing_error_stage = None
    meeting.status = "processed"
    meeting.processing_completed_at = utcnow()
    db.commit()
    logger.info("AI summary generation completed for meeting %s", meeting_id)
    return True


def _mark_summary_failed(
    meeting_id: str, audio_filename: str | None, message: str
) -> None:
    db = SessionLocal()
    try:
        meeting = db.get(Meeting, meeting_id)
        if (
            meeting is None
            or meeting.summary_status != "processing"
            or meeting.audio_filename != audio_filename
            or meeting.transcription_status != "completed"
        ):
            return
        meeting.summary_status = "failed"
        meeting.summary_error = message[:1000]
        meeting.processing_error_stage = "summary"
        meeting.status = "failed"
        meeting.processing_completed_at = utcnow()
        db.commit()
    except Exception:
        db.rollback()
        logger.exception("Could not record summary failure for meeting %s", meeting_id)
    finally:
        db.close()
