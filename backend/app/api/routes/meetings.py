"""Meeting CRUD and related resource endpoints."""

from datetime import date
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.schemas.transcript import (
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
    ParticipantOut,
    SummaryOut,
    TopicListResponse,
    TranscriptResponse,
)
from app.services import ai_service, meeting_service, transcript_import_service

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
