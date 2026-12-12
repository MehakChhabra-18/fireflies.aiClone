"""Transcript highlight/comment persistence and ownership rules."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import TranscriptAnnotation, TranscriptSegment
from app.schemas.annotation import (
    AnnotationCreate,
    AnnotationListResponse,
    AnnotationOut,
    AnnotationUpdate,
)
from app.services.meeting_service import (
    InvalidInputError,
    NotFoundError,
    _find_meeting,
    get_or_create_owner,
)


def _annotation_out(annotation: TranscriptAnnotation) -> AnnotationOut:
    return AnnotationOut.model_validate(annotation)


def _find_annotation(db: Session, annotation_id: str, user_id: str) -> TranscriptAnnotation:
    annotation = db.scalar(
        select(TranscriptAnnotation).where(
            TranscriptAnnotation.id == annotation_id,
            TranscriptAnnotation.user_id == user_id,
        )
    )
    if annotation is None:
        raise NotFoundError("Annotation not found")
    return annotation


def _find_segment(db: Session, meeting_id: str, segment_id: str) -> TranscriptSegment:
    segment = db.get(TranscriptSegment, segment_id)
    if segment is None or segment.meeting_id != meeting_id:
        raise NotFoundError("Transcript segment not found for this meeting")
    return segment


def list_annotations(db: Session, meeting_id: str) -> AnnotationListResponse:
    _find_meeting(db, meeting_id)
    owner = get_or_create_owner(db)
    annotations = (
        db.scalars(
            select(TranscriptAnnotation)
            .join(TranscriptSegment, TranscriptSegment.id == TranscriptAnnotation.segment_id)
            .where(
                TranscriptAnnotation.meeting_id == meeting_id,
                TranscriptAnnotation.user_id == owner.id,
            )
            .order_by(TranscriptSegment.sequence.asc())
        )
        .unique()
        .all()
    )
    return AnnotationListResponse(
        meeting_id=meeting_id,
        total=len(annotations),
        items=[_annotation_out(annotation) for annotation in annotations],
    )


def create_annotation(
    db: Session, meeting_id: str, payload: AnnotationCreate
) -> AnnotationOut:
    """Create the annotation for a segment, or update it if one already exists."""

    _find_meeting(db, meeting_id)
    _find_segment(db, meeting_id, payload.segment_id)
    owner = get_or_create_owner(db)

    existing = db.scalar(
        select(TranscriptAnnotation).where(
            TranscriptAnnotation.segment_id == payload.segment_id,
            TranscriptAnnotation.user_id == owner.id,
        )
    )

    if existing is not None:
        changes = payload.model_dump(exclude_unset=True)
        if "comment" in changes:
            existing.comment = changes["comment"]
        # A highlight-only POST keeps an existing comment instead of wiping it.
        existing.is_highlighted = bool(changes.get("is_highlighted", existing.is_highlighted))
        if not existing.is_highlighted and existing.comment is None:
            raise InvalidInputError("Add a comment or keep the highlight enabled")
        annotation = existing
    else:
        annotation = TranscriptAnnotation(
            meeting_id=meeting_id,
            segment_id=payload.segment_id,
            user_id=owner.id,
            is_highlighted=payload.is_highlighted,
            comment=payload.comment,
        )
        db.add(annotation)

    db.commit()
    db.refresh(annotation)
    return _annotation_out(annotation)


def update_annotation(
    db: Session, annotation_id: str, payload: AnnotationUpdate
) -> AnnotationOut:
    owner = get_or_create_owner(db)
    annotation = _find_annotation(db, annotation_id, owner.id)
    changes = payload.model_dump(exclude_unset=True)
    if not changes:
        return _annotation_out(annotation)

    if "comment" in changes:
        annotation.comment = changes["comment"]
    if changes.get("is_highlighted") is not None:
        annotation.is_highlighted = bool(changes["is_highlighted"])

    if not annotation.is_highlighted and annotation.comment is None:
        raise InvalidInputError(
            "An annotation with no highlight or comment should be deleted instead"
        )

    db.commit()
    db.refresh(annotation)
    return _annotation_out(annotation)


def delete_annotation(db: Session, annotation_id: str) -> None:
    owner = get_or_create_owner(db)
    annotation = _find_annotation(db, annotation_id, owner.id)
    db.delete(annotation)
    db.commit()
