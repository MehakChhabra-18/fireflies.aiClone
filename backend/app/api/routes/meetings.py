"""Meeting CRUD and related resource endpoints."""

import json
from datetime import date, datetime
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, File, Form, Query, Response, UploadFile, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.database.session import get_db
from app.models import Meeting
from app.schemas.transcript import (
    ImportParticipantIn,
    RecordingUploadOut,
    TranscriptImportIn,
    TranscriptImportOut,
    TranscriptPreviewIn,
    TranscriptPreviewOut,
)
from app.schemas.meeting import (
    ActionItemCreate,
    ActionItemListResponse,
    ActionItemOut,
    ActionItemUpdate,
    MeetingCreate,
    MeetingIntelligenceOut,
    MeetingListResponse,
    MeetingOut,
    MeetingUpdate,
    ParticipantInput,
    ParticipantOut,
    SummaryOut,
    TopicListResponse,
    TranscriptResponse,
)
from app.services import (
    ai_service,
    audio_service,
    meeting_service,
    processing_pipeline,
    transcript_import_service,
)

router = APIRouter(tags=["meetings"])

DBDep = Annotated[Session, Depends(get_db)]


@router.get("/meetings", response_model=MeetingListResponse)
def list_meetings(
    db: DBDep,
    search: Annotated[str | None, Query(max_length=200)] = None,
    participant: Annotated[str | None, Query(max_length=200)] = None,
    topic: Annotated[str | None, Query(max_length=80)] = None,
    start_date: Annotated[date | None, Query()] = None,
    end_date: Annotated[date | None, Query()] = None,
    sort: Annotated[Literal["newest", "oldest"], Query()] = "newest",
    page: Annotated[int, Query(ge=1)] = 1,
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
) -> MeetingListResponse:
    """List meetings with search, filters, sorting and pagination."""

    return meeting_service.list_meetings(
        db,
        search=search,
        participant=participant,
        topic=topic,
        start_date=start_date,
        end_date=end_date,
        sort=sort,
        page=page,
        limit=limit,
    )


@router.get("/meetings/{meeting_id}", response_model=MeetingOut)
def get_meeting(meeting_id: str, db: DBDep) -> MeetingOut:
    """Single meeting with its metadata and participants."""

    return meeting_service.get_meeting(db, meeting_id)


@router.post(
    "/meetings",
    response_model=MeetingOut,
    status_code=status.HTTP_201_CREATED,
)
def create_meeting(payload: MeetingCreate, db: DBDep) -> MeetingOut:
    """Create a meeting (metadata + participants only for now)."""

    return meeting_service.create_meeting(db, payload)


@router.patch("/meetings/{meeting_id}", response_model=MeetingOut)
def update_meeting(meeting_id: str, payload: MeetingUpdate, db: DBDep) -> MeetingOut:
    """Partially update a meeting's title, description, time or participants."""

    return meeting_service.update_meeting(db, meeting_id, payload)


@router.delete(
    "/meetings/{meeting_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    response_class=Response,
)
def delete_meeting(meeting_id: str, db: DBDep) -> Response:
    """Delete a meeting; children cascade at the database level."""

    meeting_service.delete_meeting(db, meeting_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/meetings/{meeting_id}/summary", response_model=SummaryOut)
def get_summary(meeting_id: str, db: DBDep) -> SummaryOut:
    """The single stored summary for a meeting."""

    return meeting_service.get_summary(db, meeting_id)


@router.get("/meetings/{meeting_id}/transcript", response_model=TranscriptResponse)
def get_transcript(meeting_id: str, db: DBDep) -> TranscriptResponse:
    """All transcript segments for a meeting, ordered by sequence."""

    return meeting_service.get_transcript(db, meeting_id)


@router.get(
    "/meetings/{meeting_id}/action-items",
    response_model=ActionItemListResponse,
)
def list_action_items(meeting_id: str, db: DBDep) -> ActionItemListResponse:
    """Action items for a meeting, ordered by position."""

    return meeting_service.list_action_items(db, meeting_id)


@router.post("/meetings/import/preview", response_model=TranscriptPreviewOut)
def preview_import(payload: TranscriptPreviewIn) -> TranscriptPreviewOut:
    """Parse a transcript without saving it, so the import dialog can show a preview."""

    return transcript_import_service.preview_transcript(payload)


@router.post(
    "/meetings/import",
    response_model=TranscriptImportOut,
    status_code=status.HTTP_201_CREATED,
)
def import_meeting(payload: TranscriptImportIn, db: DBDep) -> TranscriptImportOut:
    """Create a meeting from a TXT, VTT or JSON transcript (all-or-nothing)."""

    return transcript_import_service.import_transcript(db, payload)


@router.post(
    "/meetings/upload",
    response_model=RecordingUploadOut,
    status_code=status.HTTP_201_CREATED,
)
async def upload_meeting(
    db: DBDep,
    file: Annotated[UploadFile, File(description="MP3 or WAV recording")],
    title: Annotated[str, Form(min_length=1, max_length=255)],
    starts_at: Annotated[datetime, Form()],
    duration_minutes: Annotated[int | None, Form(ge=1, le=1440)] = None,
    participants: Annotated[str | None, Form()] = None,
    content: Annotated[str | None, Form(max_length=2_000_000)] = None,
    format: Annotated[str, Form()] = "auto",
    transcript: Annotated[UploadFile | None, File()] = None,
    auto_transcribe: Annotated[bool, Form()] = True,
) -> RecordingUploadOut:
    """Create a meeting from a recording plus an optional matching transcript.

    The audio is validated through the normal upload path. If attaching it fails,
    the meeting created by this request is removed so a partial meeting is not
    left behind. A transcript file takes precedence over pasted content.
    """

    participant_payload: list[ImportParticipantIn] = []
    if participants:
        try:
            raw_participants = json.loads(participants)
        except json.JSONDecodeError as exc:
            raise meeting_service.InvalidInputError("Participants must be valid JSON.") from exc
        if not isinstance(raw_participants, list):
            raise meeting_service.InvalidInputError("Participants must be a JSON list.")
        participant_payload = [
            ImportParticipantIn.model_validate(item) for item in raw_participants
        ]

    transcript_content = content or ""
    if transcript is not None:
        try:
            transcript_content = (await transcript.read()).decode("utf-8-sig")
        except UnicodeDecodeError as exc:
            raise meeting_service.InvalidInputError(
                "The transcript file must be UTF-8 text."
            ) from exc

    if transcript_content.strip():
        imported = transcript_import_service.import_transcript(
            db,
            TranscriptImportIn(
                title=title,
                starts_at=starts_at,
                duration_minutes=duration_minutes,
                participants=participant_payload,
                format=format,  # type: ignore[arg-type]
                content=transcript_content,
            ),
        )
        meeting = imported.meeting
        import_summary = imported.import_summary
    else:
        if not participant_payload:
            owner = meeting_service.get_or_create_owner(db)
            participant_payload = [
                ImportParticipantIn(name=owner.name, email=owner.email)
            ]
        meeting = meeting_service.create_meeting(
            db,
            MeetingCreate(
                title=title,
                starts_at=starts_at,
                duration_minutes=duration_minutes or 30,
                participants=[
                    ParticipantInput(name=person.name, email=person.email or "")
                    for person in participant_payload
                    if person.email
                ]
                or [
                    ParticipantInput(
                        name=meeting_service.get_or_create_owner(db).name,
                        email=meeting_service.get_or_create_owner(db).email,
                    )
                ],
            ),
        )
        import_summary = None

    try:
        await audio_service.store_audio(db, meeting.id, file)
    except Exception:
        meeting_service.delete_meeting(db, meeting.id)
        raise

    # A supplied transcript is already usable and should not be overwritten.
    # Audio-only imports enter the automatic ASR → summary pipeline.
    if not transcript_content.strip():
        meeting_model = db.get(Meeting, meeting.id)
        if meeting_model is not None:
            processing_pipeline.enqueue_meeting_pipeline(
                db, meeting_model, auto_transcribe=auto_transcribe
            )

    return RecordingUploadOut(
        meeting=meeting_service.get_meeting(db, meeting.id),
        import_summary=import_summary,
    )


@router.post(
    "/meetings/{meeting_id}/action-items",
    response_model=ActionItemOut,
    status_code=status.HTTP_201_CREATED,
)
def create_action_item(
    meeting_id: str, payload: ActionItemCreate, db: DBDep
) -> ActionItemOut:
    """Add a manually created action item to a meeting."""

    return meeting_service.create_action_item(db, meeting_id, payload)


@router.patch("/action-items/{item_id}", response_model=ActionItemOut)
def update_action_item(
    item_id: str, payload: ActionItemUpdate, db: DBDep
) -> ActionItemOut:
    """Edit an action item, or change its status (open / in_progress / done)."""

    return meeting_service.update_action_item(db, item_id, payload)


@router.delete("/action-items/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_action_item(item_id: str, db: DBDep) -> Response:
    """Remove an action item from its meeting."""

    meeting_service.delete_action_item(db, item_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/meetings/{meeting_id}/topics", response_model=TopicListResponse)
def list_topics(meeting_id: str, db: DBDep) -> TopicListResponse:
    """Topics for a meeting, chapters (with timing) first in chronological order."""

    return meeting_service.list_topics(db, meeting_id)


@router.post(
    "/meetings/{meeting_id}/generate-summary",
    response_model=MeetingIntelligenceOut,
)
def generate_summary(meeting_id: str, db: DBDep) -> MeetingIntelligenceOut:
    """Generate (or regenerate) the AI summary, action items and chapters via Gemini."""

    return ai_service.generate_meeting_intelligence(db, meeting_id)


@router.get("/participants", response_model=list[ParticipantOut])
def list_participants(db: DBDep) -> list[ParticipantOut]:
    """Distinct participants across the signed-in user's meetings."""

    return meeting_service.list_participants(db)
