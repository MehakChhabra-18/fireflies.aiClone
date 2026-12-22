"""Audio recording storage.

Bytes are written to the filesystem under a generated name; the database keeps
only metadata. Client filenames are never used for paths, which removes any
path-traversal risk. Serving is handled by the route with Starlette's
FileResponse, which supports HTTP range requests for efficient seeking.
"""

import logging
import os
import shutil
from pathlib import Path
from uuid import uuid4

from fastapi import UploadFile
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models import Meeting
from app.models.types import utcnow
from app.services.meeting_service import InvalidInputError, NotFoundError, get_meeting, _find_meeting

logger = logging.getLogger(__name__)

CHUNK_SIZE = 1024 * 1024

# extension -> (content type, sniffing helper)
_CONTENT_TYPES = {
    ".mp3": "audio/mpeg",
    ".wav": "audio/wav",
}


class FileTooLargeError(Exception):
    """The upload exceeded the configured size limit (HTTP 413)."""

    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.message = message


def storage_dir() -> Path:
    directory = Path(settings.audio_storage_dir)
    directory.mkdir(parents=True, exist_ok=True)
    return directory


def _suffix(filename: str | None) -> str:
    suffix = Path(filename or "").suffix.lower()
    if suffix not in _CONTENT_TYPES:
        raise InvalidInputError("Audio must be an MP3 or WAV file.")
    return suffix


def _looks_like_mp3(head: bytes) -> bool:
    if head.startswith(b"ID3"):
        return True
    return len(head) >= 2 and head[0] == 0xFF and (head[1] & 0xE0) == 0xE0


def _looks_like_wav(head: bytes) -> bool:
    return len(head) >= 12 and head[:4] == b"RIFF" and head[8:12] == b"WAVE"


def _sniff(suffix: str, head: bytes) -> bool:
    return _looks_like_wav(head) if suffix == ".wav" else _looks_like_mp3(head)


def _safe_path(filename: str) -> Path:
    """Resolve a stored filename inside the audio directory, rejecting escapes."""

    directory = storage_dir().resolve()
    candidate = (directory / Path(filename).name).resolve()
    if candidate.parent != directory:
        raise NotFoundError("Audio file not found")
    return candidate


def path_for_meeting(meeting: Meeting) -> Path | None:
    """Absolute path of a meeting's recording, or None when it has none."""

    if not meeting.audio_filename:
        return None
    path = _safe_path(meeting.audio_filename)
    return path if path.exists() else None


def _finalize_audio(
    db: Session,
    meeting: Meeting,
    generated: str,
    original_name: str,
    suffix: str,
    size: int,
) -> str:
    """Persist audio metadata after the destination file is in place."""

    previous = meeting.audio_filename
    meeting.audio_filename = generated
    meeting.audio_original_name = Path(original_name).name[:255]
    meeting.audio_content_type = _CONTENT_TYPES[suffix]
    meeting.audio_size_bytes = size
    meeting.audio_updated_at = utcnow()
    meeting.audio_duration_seconds = None
    try:
        db.commit()
    except Exception:
        db.rollback()
        _safe_path(generated).unlink(missing_ok=True)
        raise

    if previous and previous != generated:
        _safe_path(previous).unlink(missing_ok=True)

    logger.info("Stored audio for meeting %s (%d bytes, %s)", meeting.id, size, suffix)
    return meeting.id


async def store_audio(db: Session, meeting_id: str, upload: UploadFile) -> str:
    """Validate and save an upload, returning the meeting id.

    The file is written to a temporary name first and only moved into place once
    the extension and the leading bytes both look like the declared format.
    """

    meeting = _find_meeting(db, meeting_id)
    suffix = _suffix(upload.filename)
    declared = (upload.content_type or "").split(";")[0].strip().lower()
    allowed_types = {
        "",
        "application/octet-stream",
        "audio/mpeg",
        "audio/mpeg3",
        "audio/mp3",
        "audio/x-mpeg-3",
        "audio/wav",
        "audio/wave",
        "audio/x-wav",
        "audio/vnd.wave",
        "audio/x-pn-wav",
    }
    if declared not in allowed_types:
        raise InvalidInputError("Audio must be an MP3 or WAV file.")
    max_bytes = max(1, settings.max_audio_upload_mb) * 1024 * 1024

    generated = f"{meeting.id}-{uuid4().hex[:12]}{suffix}"
    destination = _safe_path(generated)
    temporary = _safe_path(f"{generated}.part")

    size = 0
    head = b""
    try:
        with temporary.open("wb") as handle:
            while True:
                chunk = await upload.read(CHUNK_SIZE)
                if not chunk:
                    break
                if not head:
                    head = chunk[:12]
                size += len(chunk)
                if size > max_bytes:
                    raise FileTooLargeError(
                        f"Audio must be {settings.max_audio_upload_mb} MB or smaller."
                    )
                handle.write(chunk)

        if size == 0:
            raise InvalidInputError("The audio file is empty.")
        if not _sniff(suffix, head):
            raise InvalidInputError(
                "The file does not look like a valid MP3 or WAV recording."
            )

        os.replace(temporary, destination)
    except FileTooLargeError:
        temporary.unlink(missing_ok=True)
        raise
    except InvalidInputError:
        temporary.unlink(missing_ok=True)
        raise
    except OSError as exc:
        temporary.unlink(missing_ok=True)
        logger.exception("Could not save audio upload")
        raise InvalidInputError("The recording could not be saved. Please try again.") from exc
    finally:
        # Covers client disconnects/cancellation as well as validation failures.
        temporary.unlink(missing_ok=True)

    return _finalize_audio(
        db,
        meeting,
        generated,
        upload.filename or generated,
        suffix,
        size,
    )


def attach_audio_file(
    db: Session,
    meeting_id: str,
    source: Path,
    original_name: str | None = None,
) -> str:
    """Attach a local WAV/MP3 (used by the repeatable demo importer).

    Reuses the same extension, magic-byte, size and safe-path checks as a browser
    upload; the source file is copied, never moved.
    """

    meeting = _find_meeting(db, meeting_id)
    source = Path(source)
    if not source.is_file():
        raise InvalidInputError("The audio source file is missing.")
    suffix = _suffix(source.name)
    size = source.stat().st_size
    max_bytes = max(1, settings.max_audio_upload_mb) * 1024 * 1024
    if size > max_bytes:
        raise FileTooLargeError(
            f"Audio must be {settings.max_audio_upload_mb} MB or smaller."
        )

    with source.open("rb") as handle:
        head = handle.read(12)
    if size == 0:
        raise InvalidInputError("The audio file is empty.")
    if not _sniff(suffix, head):
        raise InvalidInputError("The file does not look like a valid MP3 or WAV recording.")

    generated = f"{meeting.id}-{uuid4().hex[:12]}{suffix}"
    destination = _safe_path(generated)
    try:
        shutil.copyfile(source, destination)
    except OSError as exc:
        destination.unlink(missing_ok=True)
        logger.exception("Could not copy audio source")
        raise InvalidInputError("The recording could not be saved. Please try again.") from exc

    return _finalize_audio(
        db,
        meeting,
        generated,
        original_name or source.name,
        suffix,
        size,
    )


def delete_audio(db: Session, meeting_id: str) -> None:
    meeting = _find_meeting(db, meeting_id)
    if not meeting.audio_filename:
        raise NotFoundError("This meeting has no recording attached")
    filename = meeting.audio_filename
    meeting.audio_filename = None
    meeting.audio_original_name = None
    meeting.audio_content_type = None
    meeting.audio_size_bytes = None
    meeting.audio_updated_at = None
    meeting.audio_duration_seconds = None
    # Removing the recording cancels any pending/running automatic pipeline.
    meeting.status = "processed"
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
    db.commit()
    _safe_path(filename).unlink(missing_ok=True)
    logger.info("Deleted audio for meeting %s", meeting_id)


def require_audio(db: Session, meeting_id: str) -> tuple[Meeting, Path]:
    """Meeting + existing audio path, or a 404 that the UI can explain."""

    meeting = _find_meeting(db, meeting_id)
    path = path_for_meeting(meeting)
    if path is None:
        # The metadata can outlive the file (manual deletion); report it clearly.
        if meeting.audio_filename:
            logger.warning("Audio file missing for meeting %s", meeting_id)
            raise NotFoundError("The recording for this meeting is no longer on disk")
        raise NotFoundError("This meeting has no recording attached")
    return meeting, path


def meeting_audio_out(db: Session, meeting_id: str):
    """Small helper used by routes that return the refreshed meeting."""

    return get_meeting(db, meeting_id)
