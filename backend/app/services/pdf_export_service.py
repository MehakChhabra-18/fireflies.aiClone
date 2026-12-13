"""Readable PDF export built entirely from the meeting's saved rows."""

import io
import re
from pathlib import Path
from xml.sax.saxutils import escape

import reportlab
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    HRFlowable,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)
from sqlalchemy.orm import Session

from app.lib_format import format_clock, format_long_date
from app.services import NotFoundError
from app.services.export_service import safe_slug
from app.services import meeting_service

FONT_REGULAR = "Helvetica"
FONT_BOLD = "Helvetica-Bold"
FONT_ITALIC = "Helvetica-Oblique"


def _register_bundled_fonts() -> None:
    """Prefer ReportLab's bundled Vera fonts so accented text renders reliably."""

    global FONT_REGULAR, FONT_BOLD, FONT_ITALIC
    fonts = Path(reportlab.__file__).parent / "fonts"
    candidates = {
        "Vera": ("Vera.ttf", FONT_REGULAR),
        "VeraBold": ("VeraBd.ttf", FONT_BOLD),
        "VeraItalic": ("VeraIt.ttf", FONT_ITALIC),
    }
    registered = set(pdfmetrics.getRegisteredFontNames())
    try:
        for name, (filename, _) in candidates.items():
            if name not in registered:
                pdfmetrics.registerFont(TTFont(name, str(fonts / filename)))
        FONT_REGULAR, FONT_BOLD, FONT_ITALIC = "Vera", "VeraBold", "VeraItalic"
    except Exception:
        # The built-in Helvetica family is a valid fallback.
        FONT_REGULAR, FONT_BOLD, FONT_ITALIC = (
            "Helvetica",
            "Helvetica-Bold",
            "Helvetica-Oblique",
        )


_register_bundled_fonts()


def _styles() -> dict[str, ParagraphStyle]:
    return {
        "title": ParagraphStyle(
            "MeetingTitle",
            fontName=FONT_BOLD,
            fontSize=20,
            leading=25,
            textColor=colors.HexColor("#17171b"),
            spaceAfter=4,
        ),
        "meta": ParagraphStyle(
            "Meta",
            fontName=FONT_REGULAR,
            fontSize=9,
            leading=13,
            textColor=colors.HexColor("#5b5b66"),
        ),
        "heading": ParagraphStyle(
            "SectionHeading",
            fontName=FONT_BOLD,
            fontSize=12.5,
            leading=16,
            textColor=colors.HexColor("#3d2a93"),
            spaceBefore=10,
            spaceAfter=5,
        ),
        "body": ParagraphStyle(
            "Body",
            fontName=FONT_REGULAR,
            fontSize=9.5,
            leading=14,
            textColor=colors.HexColor("#232329"),
            spaceAfter=4,
        ),
        "bullet": ParagraphStyle(
            "Bullet",
            fontName=FONT_REGULAR,
            fontSize=9.5,
            leading=14,
            textColor=colors.HexColor("#232329"),
            leftIndent=10,
            bulletIndent=2,
            spaceAfter=2,
        ),
        "small": ParagraphStyle(
            "Small",
            fontName=FONT_REGULAR,
            fontSize=8.5,
            leading=12,
            textColor=colors.HexColor("#3f3f48"),
        ),
        "tableHead": ParagraphStyle(
            "TableHead",
            fontName=FONT_BOLD,
            fontSize=8.5,
            leading=11,
            textColor=colors.HexColor("#ffffff"),
        ),
        "transcriptMeta": ParagraphStyle(
            "TranscriptMeta",
            fontName=FONT_BOLD,
            fontSize=8.5,
            leading=12,
            textColor=colors.HexColor("#3d2a93"),
            spaceBefore=5,
            spaceAfter=1,
        ),
        "transcript": ParagraphStyle(
            "Transcript",
            fontName=FONT_REGULAR,
            fontSize=9,
            leading=13,
            textColor=colors.HexColor("#232329"),
            spaceAfter=2,
        ),
        "muted": ParagraphStyle(
            "Muted",
            fontName=FONT_ITALIC,
            fontSize=9,
            leading=13,
            textColor=colors.HexColor("#6e6e79"),
            spaceAfter=4,
        ),
    }


def _p(value: str, style: ParagraphStyle) -> Paragraph:
    clean = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", "", str(value))
    return Paragraph(escape(clean).replace("\n", "<br/>"), style)


def _bullets(text: str | None, style: ParagraphStyle) -> list[Paragraph]:
    if not text:
        return []
    items = [
        line.strip().lstrip("-•* ").strip()
        for line in text.splitlines()
        if line.strip()
    ]
    items = [item for item in items if item]
    return [Paragraph(f"- {escape(item)}", style) for item in items]


def _status_label(status: str) -> str:
    return {"open": "Open", "in_progress": "In progress", "done": "Done"}.get(
        status, status.replace("_", " ").title()
    )


def _action_items_table(db: Session, meeting_id: str, styles: dict[str, ParagraphStyle]):
    items = meeting_service.list_action_items(db, meeting_id).items
    if not items:
        return [_p("No action items were recorded.", styles["muted"])]

    rows: list[list[Paragraph]] = [
        [
            _p("Task", styles["tableHead"]),
            _p("Assignee", styles["tableHead"]),
            _p("Due", styles["tableHead"]),
            _p("Status", styles["tableHead"]),
        ]
    ]
    for item in items:
        rows.append(
            [
                _p(item.title, styles["small"]),
                _p(item.assignee.name if item.assignee else "Unassigned", styles["small"]),
                _p(item.due_date.isoformat() if item.due_date else "—", styles["small"]),
                _p(_status_label(item.status), styles["small"]),
            ]
        )

    table = Table(rows, colWidths=[88 * mm, 35 * mm, 24 * mm, 23 * mm], repeatRows=1)
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#5b3fd6")),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("GRID", (0, 0), (-1, -1), 0.35, colors.HexColor("#d8d8e2")),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f7f7fa")]),
                ("LEFTPADDING", (0, 0), (-1, -1), 5),
                ("RIGHTPADDING", (0, 0), (-1, -1), 5),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
            ]
        )
    )
    return [table]


def meeting_pdf(db: Session, meeting_id: str) -> tuple[str, bytes]:
    """Build the complete meeting packet as a PDF from the latest saved data."""

    meeting = meeting_service.get_meeting(db, meeting_id)
    transcript = meeting_service.get_transcript(db, meeting_id)
    topics = meeting_service.list_topics(db, meeting_id).items
    try:
        summary = meeting_service.get_summary(db, meeting_id)
    except NotFoundError:
        summary = None

    styles = _styles()
    buffer = io.BytesIO()
    title = meeting.title
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=18 * mm,
        rightMargin=18 * mm,
        topMargin=17 * mm,
        bottomMargin=20 * mm,
        title=title,
        author="FireFlies AI Clone",
        subject="Meeting notes, action items and transcript",
    )

    story: list = []
    story.append(_p(title, styles["title"]))
    story.append(
        _p(
            f"{format_long_date(meeting.starts_at)} | {meeting.duration_minutes} minutes",
            styles["meta"],
        )
    )
    participants = ", ".join(
        f"{person.name}{f' ({person.role})' if person.role else ''}"
        for person in meeting.participants
    ) or "No participants recorded"
    story.append(_p(f"Participants: {participants}", styles["meta"]))
    if summary and summary.generated_by:
        story.append(_p(f"Summary model: {summary.generated_by}", styles["meta"]))
    story.append(Spacer(1, 4))
    story.append(HRFlowable(width="100%", thickness=0.8, color=colors.HexColor("#d8d8e2")))

    story.append(_p("Meeting overview", styles["heading"]))
    if summary and summary.content.strip():
        story.append(_p(summary.content.strip(), styles["body"]))
    else:
        story.append(_p("No summary has been saved for this meeting.", styles["muted"]))

    story.append(_p("Key points", styles["heading"]))
    key_points = _bullets(summary.key_points if summary else None, styles["bullet"])
    if key_points:
        story.extend(key_points)
    else:
        story.append(_p("No key points were saved for this meeting.", styles["muted"]))

    story.append(_p("Key decisions", styles["heading"]))
    decisions = _bullets(summary.decisions if summary else None, styles["bullet"])
    if decisions:
        story.extend(decisions)
    else:
        story.append(_p("No decisions were recorded.", styles["muted"]))

    story.append(_p("Next steps", styles["heading"]))
    next_steps = _bullets(summary.next_steps if summary else None, styles["bullet"])
    if next_steps:
        story.extend(next_steps)
    else:
        story.append(_p("No next steps were recorded.", styles["muted"]))

    story.append(_p("Action items", styles["heading"]))
    story.extend(_action_items_table(db, meeting_id, styles))

    story.append(_p("Topics and chapters", styles["heading"]))
    if topics:
        for topic in topics:
            if topic.start_seconds is not None:
                detail = f" — {topic.description}" if topic.description else ""
                story.append(
                    _p(
                        f"- {format_clock(topic.start_seconds)} | {topic.name}{detail}",
                        styles["bullet"],
                    )
                )
            else:
                story.append(_p(f"- {topic.name}", styles["bullet"]))
    else:
        story.append(_p("No topics were recorded.", styles["muted"]))

    story.append(_p("Transcript", styles["heading"]))
    if transcript.total == 0:
        story.append(_p("No transcript is available for this meeting.", styles["muted"]))
    else:
        if any(segment.timestamps_estimated for segment in transcript.segments):
            story.append(
                _p(
                    "Times marked with ~ were estimated from word counts; they are not measured timestamps.",
                    styles["muted"],
                )
            )
        for segment in transcript.segments:
            stamp = f"{'~' if segment.timestamps_estimated else ''}{format_clock(segment.start_seconds)}"
            story.append(
                _p(f"{stamp} | {segment.speaker_name}", styles["transcriptMeta"])
            )
            story.append(_p(segment.text, styles["transcript"]))
    story.append(Spacer(1, 6))
    story.append(
        _p(
            "Generated from the saved meeting data in FireFlies AI Clone. "
            "AI summary text should be reviewed before it is acted on.",
            styles["muted"],
        )
    )

    def footer(canvas, document) -> None:
        canvas.saveState()
        canvas.setFont(FONT_REGULAR, 8)
        canvas.setFillColor(colors.HexColor("#6e6e79"))
        canvas.drawString(18 * mm, 11 * mm, "FireFlies AI Clone")
        canvas.drawRightString(A4[0] - 18 * mm, 11 * mm, f"Page {document.page}")
        canvas.restoreState()

    doc.build(story, onFirstPage=footer, onLaterPages=footer)
    filename = safe_slug(meeting.title) + "-meeting-notes.pdf"
    return filename, buffer.getvalue()


__all__ = ["meeting_pdf"]
