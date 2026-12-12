r"""Import the two AMI Meeting Corpus demo excerpts idempotently.

Real audio excerpts are stored under backend/demo_assets/ami. The matching
WhisperX provider JSON files are automatic-transcription output, not manually
verified transcripts. The importer preserves the supplied words, speaker labels
and timestamps (rounded to the existing whole-second schema), skips transcript
segments outside the audio crop, and never creates summaries, decisions or
action items.

Run from backend/:

    .\.venv\Scripts\python.exe scripts\import_ami_demos.py
"""

from __future__ import annotations

import json
import math
import sys
import wave
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path
from uuid import NAMESPACE_URL, uuid5

from sqlalchemy import delete, select

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.database.session import SessionLocal  # noqa: E402
from app.models import Meeting, Participant, TranscriptSegment  # noqa: E402
from app.services import audio_service  # noqa: E402
from app.services.meeting_service import get_or_create_owner  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
ASSET_DIR = ROOT / "demo_assets" / "ami"
DEMO_NAMESPACE = uuid5(NAMESPACE_URL, "https://firefliesclone.app/ami-demo/v1")
EMAIL_DOMAIN = "ami-demo.firefliesclone.app"


@dataclass(frozen=True)
class DemoRecording:
    key: str
    title: str
    source_meeting: str
    source_url: str
    transcript_url: str
    starts_at: datetime
    crop_start: float
    crop_end: float
    audio_file: str
    transcript_file: str
    source_note: str

    @property
    def duration(self) -> float:
        return round(self.crop_end - self.crop_start, 3)

    @property
    def meeting_id(self) -> str:
        return str(uuid5(DEMO_NAMESPACE, f"meeting/{self.key}"))

    @property
    def audio_path(self) -> Path:
        return ASSET_DIR / self.audio_file

    @property
    def transcript_path(self) -> Path:
        return ASSET_DIR / self.transcript_file


RECORDINGS = (
    DemoRecording(
        key="in1014-1050.22-1112.23",
        title="AMI IN1014 — single-speaker headset excerpt",
        source_meeting="IN1014",
        source_url=(
            "https://groups.inf.ed.ac.uk/ami/AMICorpusMirror/amicorpus/"
            "HeadsetAudio/IN1014.Mix-Headset.wav"
        ),
        transcript_url=(
            "https://whisperx.app/samples/whisperx/human-solo/provider.json"
        ),
        starts_at=datetime(2005, 10, 11, 0, 0),
        crop_start=1050.22,
        crop_end=1112.23,
        audio_file="IN1014_1050.22-1112.23.wav",
        transcript_file="IN1014_provider.json",
        source_note=(
            "The supplied provider.json contains one automatic speaker label "
            "(SPEAKER_00). All five segments end inside the 62.01 s crop."
        ),
    ),
    DemoRecording(
        key="en2009d-4941.96-4965.24",
        title="AMI EN2009d — two-speaker headset excerpt",
        source_meeting="EN2009d",
        source_url=(
            "https://groups.inf.ed.ac.uk/ami/AMICorpusMirror/amicorpus/"
            "HeadsetAudio/EN2009d.Mix-Headset.wav"
        ),
        transcript_url=(
            "https://whisperx.app/samples/whisperx/human-conversation/provider.json"
        ),
        starts_at=datetime(2005, 11, 7, 0, 0),
        crop_start=4941.96,
        crop_end=4965.24,
        audio_file="EN2009d_4941.96-4965.24.wav",
        transcript_file="EN2009d_provider.json",
        source_note=(
            "The supplied provider.json contains 25 segments up to 96.1 s. Only "
            "the first five segments begin inside the supplied 23.28 s crop; "
            "later segments are outside this audio and are not imported."
        ),
    ),
)


def _speaker_email(demo: DemoRecording, speaker: str) -> str:
    slug = "".join(ch.lower() if ch.isalnum() else "-" for ch in speaker).strip("-")
    return f"{slug}.{demo.key}@{EMAIL_DOMAIN}"


def _description(demo: DemoRecording) -> str:
    return (
        "Real audio excerpt from the AMI Meeting Corpus, AMI Consortium / "
        "University of Edinburgh, CC BY 4.0. "
        f"Source meeting {demo.source_meeting}; excerpt "
        f"{demo.crop_start:.2f}-{demo.crop_end:.2f} s ({demo.duration:.2f} s) "
        "from the Mix-Headset signal. Transcript: automatic ASR from the supplied "
        "WhisperX provider JSON, not manually verified and not error-free. Supplied "
        "words and speaker labels are preserved; sub-second timestamps are rounded "
        "to the existing whole-second schema. "
        f"{demo.source_note} "
        "No summary, decisions, action items or additional dialogue were generated. "
        "Not endorsed by the AMI Consortium or the University of Edinburgh. Full "
        "source URLs and license: backend/demo_assets/ami/ATTRIBUTION.md."
    )


def _duration_minutes(seconds: float) -> int:
    """Existing meeting metadata stores whole minutes; exact audio is on the file."""

    return max(1, round(seconds / 60))


def _load_segments(demo: DemoRecording) -> list[dict]:
    payload = json.loads(demo.transcript_path.read_text(encoding="utf-8"))
    raw_segments = payload.get("segments")
    if not isinstance(raw_segments, list) or not raw_segments:
        raise ValueError(f"{demo.key}: provider JSON has no segments")

    duration_floor = math.floor(demo.duration)
    segments: list[dict] = []
    for raw in raw_segments:
        if not isinstance(raw, dict):
            continue
        start = float(raw.get("start", 0))
        end = float(raw.get("end", 0))
        text = str(raw.get("text", "")).strip()
        speaker = str(raw.get("speaker", "")).strip()
        # Preserve only turns that begin inside the excerpt. The provider files
        # may contain context before or after the cropped audio.
        if start >= demo.duration:
            continue
        if not text or not speaker:
            continue
        start_s = max(0, math.floor(start))
        end_s = min(duration_floor, max(start_s + 1, math.ceil(end)))
        if end_s <= start_s:
            continue
        segments.append(
            {
                "start": start_s,
                "end": end_s,
                "speaker": speaker,
                "text": text,
            }
        )

    segments.sort(key=lambda item: (item["start"], item["end"]))
    for index in range(1, len(segments)):
        if segments[index]["start"] < segments[index - 1]["start"]:
            raise ValueError(f"{demo.key}: transcript segments are out of order")
    if not segments:
        raise ValueError(f"{demo.key}: no transcript segments fall inside the crop")
    return segments


def _apply_segments(
    db,
    demo: DemoRecording,
    meeting: Meeting,
    segments: list[dict],
    participants: dict[str, Participant],
) -> bool:
    existing = list(
        db.scalars(
            select(TranscriptSegment)
            .where(TranscriptSegment.meeting_id == meeting.id)
            .order_by(TranscriptSegment.sequence.asc())
        )
    )
    desired = [
        {
            "sequence": index,
            "speaker_name": segment["speaker"],
            "participant_id": participants[segment["speaker"]].id,
            "start_seconds": segment["start"],
            "end_seconds": segment["end"],
            "text": segment["text"],
            "timestamps_estimated": False,
        }
        for index, segment in enumerate(segments, start=1)
    ]
    current = [
        {
            "sequence": segment.sequence,
            "speaker_name": segment.speaker_name,
            "participant_id": segment.participant_id,
            "start_seconds": segment.start_seconds,
            "end_seconds": segment.end_seconds,
            "text": segment.text,
            "timestamps_estimated": segment.timestamps_estimated,
        }
        for segment in existing
    ]
    if current == desired:
        return False

    db.execute(
        delete(TranscriptSegment).where(TranscriptSegment.meeting_id == meeting.id)
    )
    for index, item in enumerate(desired, start=1):
        db.add(
            TranscriptSegment(
                id=str(uuid5(DEMO_NAMESPACE, f"segment/{demo.key}/{index}")),
                meeting_id=meeting.id,
                sequence=item["sequence"],
                speaker_name=item["speaker_name"],
                participant_id=item["participant_id"],
                start_seconds=item["start_seconds"],
                end_seconds=item["end_seconds"],
                text=item["text"],
                timestamps_estimated=False,
            )
        )
    return True


def import_demo(db, demo: DemoRecording) -> dict:
    if not demo.audio_path.is_file():
        raise FileNotFoundError(f"Missing audio asset: {demo.audio_path}")
    if not demo.transcript_path.is_file():
        raise FileNotFoundError(f"Missing transcript asset: {demo.transcript_path}")

    with wave.open(str(demo.audio_path), "rb") as handle:
        actual_duration = handle.getnframes() / handle.getframerate()
        if handle.getnchannels() != 1 or handle.getsampwidth() != 2:
            raise ValueError(f"{demo.key}: expected mono 16-bit PCM audio")
    if abs(actual_duration - demo.duration) > 0.01:
        raise ValueError(
            f"{demo.key}: audio is {actual_duration:.3f}s, expected {demo.duration:.3f}s"
        )

    segments = _load_segments(demo)
    owner = get_or_create_owner(db)
    meeting = db.get(Meeting, demo.meeting_id)
    created = meeting is None
    if meeting is None:
        meeting = Meeting(
            id=demo.meeting_id,
            owner_id=owner.id,
            title=demo.title,
            description=_description(demo),
            starts_at=demo.starts_at,
            duration_minutes=_duration_minutes(demo.duration),
            status="processed",
        )
        db.add(meeting)
        db.flush()
    else:
        meeting.title = demo.title
        meeting.description = _description(demo)
        meeting.starts_at = demo.starts_at
        meeting.duration_minutes = _duration_minutes(demo.duration)
        meeting.status = "processed"

    participants: dict[str, Participant] = {}
    for speaker in dict.fromkeys(segment["speaker"] for segment in segments):
        email = _speaker_email(demo, speaker)
        participant = db.scalar(select(Participant).where(Participant.email == email))
        if participant is None:
            participant = Participant(
                id=str(uuid5(DEMO_NAMESPACE, f"participant/{demo.key}/{speaker}")),
                name=speaker,
                email=email,
                title="AMI automatic diarization label",
            )
            db.add(participant)
            db.flush()
        else:
            participant.name = speaker
            participant.title = "AMI automatic diarization label"
        participants[speaker] = participant
    meeting.participants = list(participants.values())

    transcript_changed = _apply_segments(db, demo, meeting, segments, participants)
    db.commit()

    audio_changed = False
    current_audio = audio_service.path_for_meeting(meeting)
    # Never replace an existing recording: a demo meeting may have been given a
    # user upload through the normal UI. Only attach when no playable file exists.
    if current_audio is None:
        audio_service.attach_audio_file(
            db,
            meeting.id,
            demo.audio_path,
            original_name=demo.audio_path.name,
        )
        audio_changed = True
    db.refresh(meeting)

    return {
        "key": demo.key,
        "meeting_id": meeting.id,
        "created": created,
        "transcript_changed": transcript_changed,
        "audio_changed": audio_changed,
        "segments": len(segments),
        "speakers": sorted(participants),
        "duration": demo.duration,
    }


def main() -> int:
    results = []
    with SessionLocal() as db:
        for demo in RECORDINGS:
            results.append(import_demo(db, demo))

    print("AMI demo import complete")
    for result in results:
        state = "created" if result["created"] else "existing"
        print(
            f"  {result['key']}: {state}, {result['segments']} segments, "
            f"{result['duration']:.2f}s, speakers={', '.join(result['speakers'])}, "
            f"audio={'updated' if result['audio_changed'] else 'kept'}, "
            f"transcript={'updated' if result['transcript_changed'] else 'kept'}, "
            f"meeting={result['meeting_id']}"
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
