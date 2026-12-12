"""Transcript highlight and comment endpoints."""

from typing import Annotated

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.schemas.annotation import AnnotationCreate, AnnotationListResponse, AnnotationOut, AnnotationUpdate
from app.services import annotation_service

router = APIRouter(tags=["annotations"])

DBDep = Annotated[Session, Depends(get_db)]


@router.get(
    "/meetings/{meeting_id}/annotations",
    response_model=AnnotationListResponse,
)
def list_annotations(meeting_id: str, db: DBDep) -> AnnotationListResponse:
    """Highlights and comments for one meeting, in transcript order."""

    return annotation_service.list_annotations(db, meeting_id)


@router.post(
    "/meetings/{meeting_id}/annotations",
    response_model=AnnotationOut,
    status_code=status.HTTP_201_CREATED,
)
def create_annotation(
    meeting_id: str, payload: AnnotationCreate, db: DBDep
) -> AnnotationOut:
    """Highlight a segment and/or attach a comment (upserts the segment's annotation)."""

    return annotation_service.create_annotation(db, meeting_id, payload)


@router.patch("/annotations/{annotation_id}", response_model=AnnotationOut)
def update_annotation(
    annotation_id: str, payload: AnnotationUpdate, db: DBDep
) -> AnnotationOut:
    """Edit the comment or toggle the highlight."""

    return annotation_service.update_annotation(db, annotation_id, payload)


@router.delete(
    "/annotations/{annotation_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    response_class=Response,
)
def delete_annotation(annotation_id: str, db: DBDep) -> Response:
    """Delete the annotation (highlight and comment) for the signed-in user."""

    annotation_service.delete_annotation(db, annotation_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
