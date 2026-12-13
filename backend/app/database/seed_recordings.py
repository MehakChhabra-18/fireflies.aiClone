"""Idempotent seed for the three original TTS sample recordings.

The audio assets live in ``backend/assets/sample_meetings`` and are copied into
the configured audio storage directory on first seed. The manifest is produced
by ``scripts/generate_sample_recordings.py``, so transcript timestamps always
match the generated WAV files.

The helper is safe to call on every startup: existing meetings are never
duplicated and their user edits (including AI-regenerated summaries) are kept.
"""

from __future__ import annotations

import json
import shutil
from datetime import date, datetime
from pathlib import Path
from uuid import NAMESPACE_URL, uuid5

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import ActionItem, Meeting, Participant, Summary, Topic, TranscriptSegment, User
from app.models.meeting import meeting_participants
from app.services.audio_service import storage_dir

BACKEND_ROOT = Path(__file__).resolve().parents[2]
MANIFEST_PATH = BACKEND_ROOT / "assets" / "sample_meetings" / "manifest.json"
SEED_NAMESPACE = uuid5(NAMESPACE_URL, "https://firefliesclone.app/seed/recordings/v1")


def _stable_id(*parts: str) -> str:
    return str(uuid5(SEED_NAMESPACE, "|".join(parts)))


def _load_manifest() -> dict:
    if not MANIFEST_PATH.exists():
        return {"meetings": []}
    return json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))


def _ensure_audio(meeting: Meeting, entry: dict) -> None:
    asset_name = entry.get("audio_asset")
    if not asset_name:
        return
    asset = MANIFEST_PATH.parent / asset_name
    if not asset.exists():
        return
    target = storage_dir() / f"seed-{entry['key']}.wav"
    if not target.exists() or target.stat().st_size != asset.stat().st_size:
        shutil.copy2(asset, target)
    meeting.audio_filename = target.name
    meeting.audio_original_name = entry.get("audio_original_name") or asset.name
    meeting.audio_content_type = "audio/wav"
    meeting.audio_size_bytes = target.stat().st_size


def _participant(session: Session, person: dict) -> Participant:
    email = person["email"].strip().lower()
    participant = session.scalar(select(Participant).where(Participant.email == email))
    if participant is None:
        participant = session.scalar(select(Participant).where(Participant.name == person["name"]))
    if participant is None:
        participant = Participant(
            id=_stable_id("participant", email),
            name=person["name"],
            email=email,
            title=person.get("title"),
        )
        session.add(participant)
        session.flush()
    return participant


def _assignee(session: Session, name: str) -> Participant:
    participant = session.scalar(select(Participant).where(Participant.name == name))
    if participant is not None:
        return participant
    email = f"{name.lower().replace(' ', '.')}@firefliesclone.app"
    participant = session.scalar(select(Participant).where(Participant.email == email))
    if participant is None:
        participant = Participant(
            id=_stable_id("participant", email),
            name=name,
            email=email,
        )
        session.add(participant)
        session.flush()
    return participant


def seed_sample_recordings(session: Session, owner: User) -> None:
    """Ensure the three TTS sample meetings and their audio exist."""

    manifest = _load_manifest()
    for entry in manifest.get("meetings", []):
        meeting_id = _stable_id("meeting", entry["key"])
        meeting = session.scalar(select(Meeting).where(Meeting.id == meeting_id))
        if meeting is None:
            meeting = session.scalar(select(Meeting).where(Meeting.title == entry["title"]))
        if meeting is not None:
            _ensure_audio(meeting, entry)
            continue

        meeting = Meeting(
            id=meeting_id,
            owner_id=owner.id,
            title=entry["title"],
            description=entry["description"],
            starts_at=datetime.fromisoformat(entry["starts_at"]),
            duration_minutes=int(entry["duration_minutes"]),
            status="processed",
        )
        _ensure_audio(meeting, entry)
        session.add(meeting)
        session.flush()

        participants: dict[str, Participant] = {}
        roles: dict[str, str] = {}
        for person in entry.get("participants", []):
            participant = _participant(session, person)
            meeting.participants.append(participant)
            participants[person["name"]] = participant
            if person.get("role"):
                roles[participant.id] = person["role"]
        session.flush()
        for participant_id, role in roles.items():
            session.execute(
                meeting_participants.update()
                .where(
                    meeting_participants.c.meeting_id == meeting.id,
                    meeting_participants.c.participant_id == participant_id,
                )
                .values(role=role)
            )

        for topic_name in entry.get("topics", []):
            topic = session.scalar(select(Topic).where(Topic.name == topic_name))
            if topic is None:
                topic = Topic(id=_stable_id("topic", topic_name), name=topic_name)
                session.add(topic)
                session.flush()
            meeting.topics.append(topic)

        summary = entry.get("summary")
        if summary:
            session.add(
                Summary(
                    id=_stable_id("summary", entry["key"]),
                    meeting_id=meeting.id,
                    content=summary["content"],
                    key_points=summary.get("key_points"),
                    decisions=summary.get("decisions"),
                    next_steps=summary.get("next_steps"),
                )
            )

        for index, item in enumerate(entry.get("action_items", [])):
            session.add(
                ActionItem(
                    id=_stable_id("action", entry["key"], str(index), item["title"]),
                    meeting_id=meeting.id,
                    title=item["title"],
                    description=item.get("description"),
                    assignee=_assignee(session, item["assignee"]) if item.get("assignee") else None,
                    due_date=date.fromisoformat(item["due"]) if item.get("due") else None,
                    status=item.get("status", "open"),
                    position=index,
                )
            )

        for index, segment in enumerate(entry.get("segments", []), start=1):
            speaker = participants.get(segment["speaker"])
            if speaker is None:
                raise RuntimeError(f"{entry['key']}: unknown speaker {segment['speaker']!r}")
            if segment["end"] <= segment["start"]:
                raise RuntimeError(f"{entry['key']}: segment {index} has an empty time range")
            session.add(
                TranscriptSegment(
                    id=_stable_id("segment", entry["key"], str(index)),
                    meeting_id=meeting.id,
                    sequence=index,
                    speaker_name=segment["speaker"],
                    participant_id=speaker.id,
                    start_seconds=int(segment["start"]),
                    end_seconds=int(segment["end"]),
                    text=segment["text"],
                )
            )
        session.flush()
