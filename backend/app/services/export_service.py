"""Exports built from stored data only (transcript TXT/VTT, summary Markdown)."""

import re
from datetime import datetime

from sqlalchemy.orm import Session

from app.lib_format import format_clock, format_long_date
from app.services import meeting_service  # noqa: F401  (module import, not package re-export)


class ExportConflictError(Exception):
    """The requested format cannot faithfully represent the stored data (HTTP 409)."""

    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.message = message


def safe_slug(value: str, fallback: str = "meeting") -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.casefold()).strip("-")
    return (slug[:70] or fallback)


def _stamp(seconds: int, estimated: bool) -> str:
    prefix = "~" if estimated else ""
    return f"[{prefix}{format_clock(seconds)}]"


def _vtt_time(seconds: int) -> str:
    safe = max(0, int(seconds))
    hours, remainder = divmod(safe, 3600)
    minutes, secs = divmod(remainder, 60)
    return f"{hours:02d}:{minutes:02d}:{secs:02d}.000"


def transcript_txt(db: Session, meeting_id: str) -> tuple[str, str]:
    meeting = meeting_service.get_meeting(db, meeting_id)
    transcript = meeting_service.get_transcript(db, meeting_id)
    if transcript.total == 0:
        raise ExportConflictError("This meeting has no transcript to export.")

    lines = [
        meeting.title,
        f"Date: {format_long_date(meeting.starts_at)}",
        f"Duration: {meeting.duration_minutes} minutes",
        "Participants: " + ", ".join(person.name for person in meeting.participants),
        "",
    ]
    if any(segment.timestamps_estimated for segment in transcript.segments):
        lines.append("Note: times marked with ~ were estimated from word counts, not measured.")
        lines.append("")
    for segment in transcript.segments:
        lines.append(
            f"{_stamp(segment.start_seconds, segment.timestamps_estimated)} "
            f"{segment.speaker_name}: {segment.text}"
        )
    return safe_slug(meeting.title) + "-transcript.txt", "\n".join(lines) + "\n"


def transcript_vtt(db: Session, meeting_id: str) -> tuple[str, str]:
    meeting = meeting_service.get_meeting(db, meeting_id)
    transcript = meeting_service.get_transcript(db, meeting_id)
    if transcript.total == 0:
        raise ExportConflictError("This meeting has no transcript to export.")
    if any(segment.timestamps_estimated for segment in transcript.segments):
        raise ExportConflictError(
            "WebVTT needs measured timestamps. This transcript's times were estimated, "
            "so export it as TXT instead."
        )

    lines = ["WEBVTT", "", f"NOTE {meeting.title}"]
    for segment in transcript.segments:
        end = max(segment.end_seconds, segment.start_seconds + 1)
        lines.append("")
        lines.append(f"{_vtt_time(segment.start_seconds)} --> {_vtt_time(end)}")
        lines.append(f"<v {segment.speaker_name}>{segment.text}")
    return safe_slug(meeting.title) + "-transcript.vtt", "\n".join(lines) + "\n"


def summary_markdown(db: Session, meeting_id: str) -> tuple[str, str]:
    meeting = meeting_service.get_meeting(db, meeting_id)
    summary = meeting_service.get_summary(db, meeting_id)  # 404 when absent
    action_items = meeting_service.list_action_items(db, meeting_id).items
    topics = meeting_service.list_topics(db, meeting_id).items

    lines = [
        f"# {meeting.title}",
        "",
        f"- **Date:** {format_long_date(meeting.starts_at)}",
        f"- **Duration:** {meeting.duration_minutes} minutes",
        "- **Participants:** " + ", ".join(person.name for person in meeting.participants),
    ]
    if summary.generated_by:
        lines.append(f"- **Summary model:** {summary.generated_by}")
    lines += ["", "## Overview", "", summary.content.strip(), ""]

    if summary.key_points and summary.key_points.strip():
        lines += ["## Key points", "", summary.key_points.strip(), ""]
    if summary.decisions and summary.decisions.strip():
        lines += ["## Key decisions", "", summary.decisions.strip(), ""]
    if summary.next_steps and summary.next_steps.strip():
        lines += ["## Next steps", "", summary.next_steps.strip(), ""]

    lines += ["## Action items", ""]
    if not action_items:
        lines.append("_No action items._")
    for item in action_items:
        owner = f" — {item.assignee.name}" if item.assignee else ""
        due = f" (due {item.due_date.isoformat()})" if item.due_date else ""
        mark = "x" if item.status == "done" else " "
        lines.append(f"- [{mark}] {item.title}{owner}{due} · `{item.status}`")
    lines.append("")

    chapters = [topic for topic in topics if topic.start_seconds is not None]
    if chapters:
        lines += ["## Chapters", ""]
        for chapter in chapters:
            stamp = format_clock(chapter.start_seconds or 0)
            detail = f" — {chapter.description}" if chapter.description else ""
            lines.append(f"- **{stamp}** {chapter.name}{detail}")
        lines.append("")

    return safe_slug(meeting.title) + "-summary.md", "\n".join(lines).rstrip() + "\n"


def vtt_available(db: Session, meeting_id: str) -> bool:
    transcript = meeting_service.get_transcript(db, meeting_id)
    return transcript.total > 0 and not any(
        segment.timestamps_estimated for segment in transcript.segments
    )


def timestamp_label(seconds: int) -> str:
    return format_clock(seconds)


__all__ = [
    "ExportConflictError",
    "safe_slug",
    "summary_markdown",
    "timestamp_label",
    "transcript_txt",
    "transcript_vtt",
    "vtt_available",
]
