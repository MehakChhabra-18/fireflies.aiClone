"""Verify the real AMI demo assets, importer idempotency and stored API data."""

import hashlib
import json
import os
import sys
import wave
from pathlib import Path

import requests

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
sys.path.insert(0, str(Path(__file__).resolve().parent))

from app.database.session import SessionLocal  # noqa: E402
from import_ami_demos import RECORDINGS, import_demo  # noqa: E402

BASE = os.environ.get("MEETLY_API", "http://127.0.0.1:8000/api")
ASSET_DIR = Path(__file__).resolve().parents[1] / "demo_assets" / "ami"

passed = 0
failed = 0


def check(label: str, condition: bool, detail: str = "") -> None:
    global passed, failed
    if condition:
        passed += 1
        print(f"  PASS  {label}")
    else:
        failed += 1
        print(f"  FAIL  {label}" + (f" ({detail})" if detail else ""))


def wav_info(path: Path) -> dict:
    with wave.open(str(path), "rb") as handle:
        return {
            "channels": handle.getnchannels(),
            "rate": handle.getframerate(),
            "width": handle.getsampwidth(),
            "frames": handle.getnframes(),
            "duration": round(handle.getnframes() / handle.getframerate(), 3),
        }


def main() -> int:
    listing = requests.get(f"{BASE}/meetings", params={"limit": 100}, timeout=30).json()
    base_total = listing["total"]
    check("library contains the two demo meetings", base_total >= 10, str(base_total))
    check(
        "the original eight synthetic meetings remain",
        len([
            item
            for item in listing["items"]
            if not item["title"].startswith("AMI ")
            and "Synthetic TTS sample" not in (item.get("description") or "")
        ]) == 8,
    )

    for demo in RECORDINGS:
        print(f"== {demo.source_meeting} ==")
        audio_path = demo.audio_path
        transcript_path = demo.transcript_path
        check(f"{demo.source_meeting} audio asset exists", audio_path.is_file(), str(audio_path))
        check(f"{demo.source_meeting} transcript asset exists", transcript_path.is_file(), str(transcript_path))

        info = wav_info(audio_path)
        check(f"{demo.source_meeting} audio is mono", info["channels"] == 1, str(info))
        check(f"{demo.source_meeting} audio is 16 kHz", info["rate"] == 16000, str(info))
        check(f"{demo.source_meeting} audio is 16-bit PCM", info["width"] == 2, str(info))
        check(
            f"{demo.source_meeting} crop duration is exact",
            abs(info["duration"] - demo.duration) < 0.01,
            f"{info['duration']} vs {demo.duration}",
        )
        with audio_path.open("rb") as handle:
            header = handle.read(12)
        check(
            f"{demo.source_meeting} audio has a WAV header",
            header[:4] == b"RIFF" and header[8:12] == b"WAVE",
            repr(header),
        )

        raw = json.loads(transcript_path.read_text(encoding="utf-8"))
        raw_segments = raw["segments"]
        inside = [segment for segment in raw_segments if float(segment["start"]) < demo.duration]
        check(
            f"{demo.source_meeting} supplied JSON parsed",
            isinstance(raw_segments, list) and len(raw_segments) > 0,
            str(len(raw_segments)),
        )
        check(
            f"{demo.source_meeting} has segments inside the crop",
            len(inside) > 0,
            str(len(inside)),
        )
        speakers = {segment["speaker"] for segment in inside}

        meeting = requests.get(f"{BASE}/meetings/{demo.meeting_id}", timeout=30)
        check(f"{demo.source_meeting} meeting exists", meeting.status_code == 200, str(meeting.status_code))
        body = meeting.json() if meeting.status_code == 200 else {}
        check(f"{demo.source_meeting} has real audio", body.get("hasAudio") is True)
        check(
            f"{demo.source_meeting} audio byte size matches the asset",
            body.get("audioSizeBytes") == audio_path.stat().st_size,
            f"{body.get('audioSizeBytes')} vs {audio_path.stat().st_size}",
        )
        check(
            f"{demo.source_meeting} original audio name is retained",
            body.get("audioOriginalName") == audio_path.name,
            str(body.get("audioOriginalName")),
        )
        check(
            f"{demo.source_meeting} description carries attribution",
            "AMI Meeting Corpus" in (body.get("description") or "")
            and "CC BY 4.0" in (body.get("description") or "")
            and "automatic" in (body.get("description") or "").lower(),
        )

        audio = requests.get(f"{BASE}/meetings/{demo.meeting_id}/audio", timeout=60)
        check(f"{demo.source_meeting} audio stream returns 200", audio.status_code == 200, str(audio.status_code))
        check(
            f"{demo.source_meeting} stream is WAV",
            audio.headers.get("content-type", "").startswith("audio/"),
            audio.headers.get("content-type", ""),
        )
        check(
            f"{demo.source_meeting} streamed bytes match the asset",
            hashlib.sha256(audio.content).hexdigest()
            == hashlib.sha256(audio_path.read_bytes()).hexdigest(),
        )
        ranged = requests.get(
            f"{BASE}/meetings/{demo.meeting_id}/audio",
            headers={"Range": "bytes=0-1023"},
            timeout=30,
        )
        check(f"{demo.source_meeting} audio supports range requests", ranged.status_code == 206, str(ranged.status_code))
        check(f"{demo.source_meeting} range returns 1024 bytes", len(ranged.content) == 1024, str(len(ranged.content)))

        transcript = requests.get(
            f"{BASE}/meetings/{demo.meeting_id}/transcript", timeout=30
        )
        check(f"{demo.source_meeting} transcript returns 200", transcript.status_code == 200, str(transcript.status_code))
        payload = transcript.json() if transcript.status_code == 200 else {}
        segments = payload.get("segments", [])
        check(f"{demo.source_meeting} imports the in-crop segments", len(segments) == len(inside), f"{len(segments)} vs {len(inside)}")
        check(
            f"{demo.source_meeting} preserves speakers",
            {segment["speakerName"] for segment in segments} == speakers,
            str(sorted({segment["speakerName"] for segment in segments})),
        )
        check(
            f"{demo.source_meeting} preserves supplied text",
            [segment["text"] for segment in segments]
            == [str(segment["text"]).strip() for segment in inside],
        )
        starts = [segment["startSeconds"] for segment in segments]
        check(f"{demo.source_meeting} timestamps are ordered", starts == sorted(starts), str(starts))
        check(
            f"{demo.source_meeting} timestamps stay inside the crop",
            all(0 <= segment["startSeconds"] <= demo.duration for segment in segments)
            and all(segment["endSeconds"] <= int(demo.duration) for segment in segments),
        )
        check(
            f"{demo.source_meeting} timestamps are measured, not estimated",
            all(segment["timestampsEstimated"] is False for segment in segments),
        )
        participant_names = {person["name"] for person in body.get("participants", [])}
        check(
            f"{demo.source_meeting} participants match supplied speakers",
            participant_names == speakers,
            str(sorted(participant_names)),
        )
        check(
            f"{demo.source_meeting} has no generated summary",
            requests.get(f"{BASE}/meetings/{demo.meeting_id}/summary", timeout=30).status_code == 404,
        )
        items = requests.get(
            f"{BASE}/meetings/{demo.meeting_id}/action-items", timeout=30
        ).json()
        check(f"{demo.source_meeting} has no invented action items", items["total"] == 0)

        with SessionLocal() as db:
            result = import_demo(db, demo)
        check(f"{demo.source_meeting} importer does not create a duplicate", result["created"] is False)
        check(f"{demo.source_meeting} importer keeps the transcript", result["transcript_changed"] is False)
        check(f"{demo.source_meeting} importer keeps the audio", result["audio_changed"] is False)

    after = requests.get(f"{BASE}/meetings", params={"limit": 100}, timeout=30).json()["total"]
    check("idempotent import does not change the meeting count", after == base_total, f"{after} vs {base_total}")

    print()
    print(f"{passed} passed, {failed} failed")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
