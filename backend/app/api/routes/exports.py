"""Export endpoints. Every file is generated from stored rows on request."""

from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Query
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.services import export_service, pdf_export_service

router = APIRouter(tags=["exports"])

DBDep = Annotated[Session, Depends(get_db)]

ExportKind = Literal["transcript", "summary"]


def _attachment(filename: str, body: str | bytes, media_type: str) -> Response:
    return Response(
        content=body,
        media_type=media_type,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/meetings/{meeting_id}/export/transcript")
def export_transcript(
    meeting_id: str,
    db: DBDep,
    format: Annotated[Literal["txt", "vtt"], Query()] = "txt",
) -> Response:
    """Download the transcript as plain text or WebVTT (measured timestamps only)."""

    if format == "vtt":
        filename, body = export_service.transcript_vtt(db, meeting_id)
        return _attachment(filename, body, "text/vtt; charset=utf-8")
    filename, body = export_service.transcript_txt(db, meeting_id)
    return _attachment(filename, body, "text/plain; charset=utf-8")


@router.get("/meetings/{meeting_id}/export/summary")
def export_summary(
    meeting_id: str,
    db: DBDep,
    format: Annotated[Literal["md"], Query()] = "md",
) -> Response:
    """Download the stored summary, action items and chapters as Markdown."""

    filename, body = export_service.summary_markdown(db, meeting_id)
    return _attachment(filename, body, "text/markdown; charset=utf-8")


@router.get("/meetings/{meeting_id}/export/pdf")
def export_pdf(meeting_id: str, db: DBDep) -> Response:
    """Download the complete meeting packet as a formatted PDF."""

    filename, body = pdf_export_service.meeting_pdf(db, meeting_id)
    return _attachment(filename, body, "application/pdf")


@router.get("/meetings/{meeting_id}/export/availability")
def export_availability(meeting_id: str, db: DBDep) -> dict[str, bool]:
    """Tell the UI which downloads are meaningful for this meeting."""

    from app.services import NotFoundError

    transcript = export_service.meeting_service.get_transcript(db, meeting_id)
    try:
        export_service.meeting_service.get_summary(db, meeting_id)
        summary_available = True
    except NotFoundError:
        summary_available = False
    return {
        "transcriptTxt": transcript.total > 0,
        "transcriptVtt": export_service.vtt_available(db, meeting_id),
        "summaryMarkdown": summary_available,
        "pdf": True,
    }
