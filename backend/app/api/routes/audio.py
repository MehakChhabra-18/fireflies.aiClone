"""Recording upload, playback (with HTTP range support), deletion and transcription retry."""

from typing import Annotated

from fastapi import APIRouter, Depends, File, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models import Meeting
from app.schemas.meeting import MeetingOut
from app.services import audio_service, processing_pipeline

router = APIRouter(tags=["audio"])

DBDep = Annotated[Session, Depends(get_db)]


@router.post(
    "/meetings/{meeting_id}/audio",
    response_model=MeetingOut,
    status_code=201,
)
async def upload_audio(
    meeting_id: str,
    db: DBDep,
    file: Annotated[UploadFile, File(description="MP3 or WAV recording")],
    auto_transcribe: bool = True,
) -> MeetingOut:
    """Attach or replace the recording for a meeting.

    The extension and leading bytes are checked, the size limit is enforced
    while streaming, and the stored name is generated (never the client's).
    Unless ``auto_transcribe=false``, a background job transcribes the new
    recording and then regenerates the transcript and AI summary.
    """

    await audio_service.store_audio(db, meeting_id, file)
    meeting = db.get(Meeting, meeting_id)
    if meeting is None:
        from app.services.meeting_service import NotFoundError

        raise NotFoundError("Meeting not found")
    processing_pipeline.enqueue_meeting_pipeline(
        db, meeting, auto_transcribe=auto_transcribe
    )
    return audio_service.meeting_audio_out(db, meeting_id)


@router.post(
    "/meetings/{meeting_id}/transcription/retry",
    response_model=MeetingOut,
)
def retry_transcription(meeting_id: str, db: DBDep) -> MeetingOut:
    """Re-queue a failed transcription/summary run without duplicating in-flight work."""

    processing_pipeline.retry_meeting_pipeline(db, meeting_id)
    return audio_service.meeting_audio_out(db, meeting_id)


@router.get("/meetings/{meeting_id}/audio")
def stream_audio(meeting_id: str, db: DBDep) -> FileResponse:
    """Serve the recording inline. Range requests are handled by Starlette."""

    meeting, path = audio_service.require_audio(db, meeting_id)
    return FileResponse(
        path,
        media_type=meeting.audio_content_type or "audio/mpeg",
        filename=meeting.audio_original_name or path.name,
        content_disposition_type="inline",
    )


@router.delete("/meetings/{meeting_id}/audio", status_code=204)
def delete_audio(meeting_id: str, db: DBDep) -> None:
    """Remove the recording from disk and clear its metadata."""

    audio_service.delete_audio(db, meeting_id)
