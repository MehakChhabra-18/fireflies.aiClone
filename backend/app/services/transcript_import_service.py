"""Transcript import: parse a pasted or uploaded transcript and store it as a meeting.

Everything is written in one transaction. If any step fails, the session is rolled back
and nothing is saved. Gemini is not involved: an imported meeting is usable even when AI
is unavailable, and no summary row is created until the user asks for one.
"""

import logging
import re
from dataclasses import dataclass
from math import ceil
from uuid import uuid4

from sqlalchemy import func, select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.models import Meeting, Participant, TranscriptSegment
from app.schemas.transcript import (
    ImportParticipantIn,
    PreviewSegmentOut,
    TranscriptImportIn,
    TranscriptImportOut,
    TranscriptPreviewIn,
    TranscriptPreviewOut,
)
from app.services.meeting_service import InvalidInputError, get_meeting, get_or_create_owner
from app.services.transcript_parser import ParsedTranscript, TranscriptFormatError, parse_transcript

logger = logging.getLogger(__name__)

PREVIEW_SEGMENTS = 8
PLACEHOLDER_EMAIL_DOMAIN = "imported.firefliesclone.app"


class TranscriptImportError(Exception):
    """Persistence failed; the import was rolled back and nothing was saved."""

    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.message = message


def _parse(content: str, fmt: str, duration_minutes: int | None) -> ParsedTranscript:
    target_seconds = duration_minutes * 60 if duration_minutes else None
    try:
        return parse_transcript(content, fmt, target_seconds)  # type: ignore[arg-type]
    except TranscriptFormatError as exc:
        raise InvalidInputError(exc.message) from exc


def preview_transcript(payload: TranscriptPreviewIn) -> TranscriptPreviewOut:
    """Parse without saving, so the UI can show what an import would produce."""

    parsed = _parse(payload.content, payload.format, payload.duration_minutes)
    return TranscriptPreviewOut(
        format=parsed.format,
        timing=parsed.timing,
        title=parsed.title,
        segment_count=len(parsed.segments),
        speakers=parsed.speakers,
        duration_seconds=parsed.duration_seconds,
        warnings=parsed.warnings,
        segments=[
            PreviewSegmentOut(
                speaker=segment.speaker,
                text=segment.text,
                start_seconds=segment.start_seconds,
                end_seconds=segment.end_seconds,
                estimated=segment.estimated,
                line=segment.line,
            )
            for segment in parsed.segments[:PREVIEW_SEGMENTS]
        ],
    )


def _slug(name: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", ".", name.casefold()).strip(".")
    return slug[:40] or "speaker"


@dataclass
class _People:
    by_name: dict[str, Participant]
    ordered: list[Participant]
    created: int
    reused: int


def _find_or_create(
    db: Session, name: str, email: str | None, people: _People
) -> Participant:
    """Reuse by email, then by case-insensitive name, and create only when neither exists."""

    if email:
        existing = db.scalar(select(Participant).where(Participant.email == email))
        if existing is not None:
            people.reused += 1
            return existing

    existing = db.scalar(select(Participant).where(func.lower(Participant.name) == name.casefold()))
    if existing is not None:
        people.reused += 1
        return existing

    participant = Participant(
        name=name,
        email=email or f"{_slug(name)}.{uuid4().hex[:8]}@{PLACEHOLDER_EMAIL_DOMAIN}",
    )
    db.add(participant)
    db.flush()
    people.created += 1
    return participant


def _resolve_people(
    db: Session,
    requested: list[ImportParticipantIn],
    speakers: list[str],
    warnings: list[str],
) -> _People:
    people = _People(by_name={}, ordered=[], created=0, reused=0)

    for person in requested:
        key = person.name.casefold()
        if key in people.by_name:
            warnings.append(f"Duplicate participant '{person.name}' was listed once and merged.")
            continue
        participant = _find_or_create(db, person.name, person.email, people)
        people.by_name[key] = participant
        people.ordered.append(participant)

    for speaker in speakers:
        key = speaker.casefold()
        if key not in people.by_name:
            participant = _find_or_create(db, speaker, None, people)
            people.by_name[key] = participant
            people.ordered.append(participant)

    return people


def import_transcript(db: Session, payload: TranscriptImportIn) -> TranscriptImportOut:
    parsed = _parse(payload.content, payload.format, payload.duration_minutes)
    owner = get_or_create_owner(db)
    warnings = list(parsed.warnings)

    try:
        people = _resolve_people(db, payload.participants, parsed.speakers, warnings)
        duration = payload.duration_minutes or max(1, ceil(parsed.duration_seconds / 60))

        meeting = Meeting(
            owner_id=owner.id,
            title=payload.title,
            starts_at=payload.starts_at,
            duration_minutes=duration,
            status="processed",
        )
        db.add(meeting)
        db.flush()
        meeting.participants = people.ordered

        for sequence, segment in enumerate(parsed.segments, start=1):
            db.add(
                TranscriptSegment(
                    meeting_id=meeting.id,
                    sequence=sequence,
                    speaker_name=segment.speaker,
                    participant_id=people.by_name[segment.speaker.casefold()].id,
                    start_seconds=segment.start_seconds,
                    end_seconds=segment.end_seconds,
                    text=segment.text,
                    timestamps_estimated=segment.estimated,
                )
            )

        db.commit()
    except SQLAlchemyError as exc:
        db.rollback()
        logger.exception("Transcript import rolled back")
        raise TranscriptImportError("The transcript could not be saved, so nothing was imported. Please try again.") from exc

    logger.info(
        "Imported transcript: %d segments, %d speakers, timing=%s",
        len(parsed.segments),
        len(parsed.speakers),
        parsed.timing,
    )
    return TranscriptImportOut(
        meeting=get_meeting(db, meeting.id),
        import_summary={
            "segment_count": len(parsed.segments),
            "speaker_count": len(parsed.speakers),
            "timing": parsed.timing,
            "participants_created": people.created,
            "participants_reused": people.reused,
            "warnings": warnings,
        },
    )
