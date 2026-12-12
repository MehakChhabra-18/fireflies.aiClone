"""Recording upload, playback (with HTTP range support) and deletion."""

from typing import Annotated

from fastapi import APIRouter, Depends, File, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.schemas.meeting import MeetingOut
from app.services import audio_service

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
) -> MeetingOut:
    """Attach or replace the recording for a meeting.

    The extension and leading bytes are checked, the size limit is enforced
    while streaming, and the stored name is generated (never the client's).
    """

    await audio_service.store_audio(db, meeting_id, file)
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
