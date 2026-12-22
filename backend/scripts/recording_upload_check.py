"""Live checks for the combined recording + optional transcript upload flow."""

import hashlib
import io
import math
import os
import struct
import sys
import wave
from pathlib import Path

import requests

BASE = os.environ.get("MEETLY_API", "http://127.0.0.1:8000/api")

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


def wav_bytes(seconds: int = 2) -> bytes:
    buffer = io.BytesIO()
    with wave.open(buffer, "wb") as handle:
        handle.setnchannels(1)
        handle.setsampwidth(2)
        handle.setframerate(8000)
        frames = bytearray()
        for index in range(8000 * seconds):
            frames += struct.pack("<h", int(300 * math.sin(2 * math.pi * 440 * index / 8000)))
        handle.writeframes(bytes(frames))
    return buffer.getvalue()


def total() -> int:
    return requests.get(f"{BASE}/meetings", params={"limit": 100}, timeout=30).json()["total"]


def main() -> int:
    created: list[str] = []
    baseline = total()
    try:
        print("== recording + transcript ==")
        audio = wav_bytes(2)
        combined = requests.post(
            f"{BASE}/meetings/upload",
            data={
                "title": "Recording and transcript upload check",
                "starts_at": "2026-12-12T19:00:00",
                "duration_minutes": "1",
                "participants": '[{"name":"Upload Tester","email":"upload.tester@example.com"}]',
                "format": "vtt",
                "content": (
                    "WEBVTT\n\n"
                    "00:00:00.000 --> 00:00:01.000\n<v Upload Tester>The recording and transcript arrive together.\n\n"
                    "00:00:01.000 --> 00:00:02.000\n<v Upload Tester>Seeking still uses real audio.\n"
                ),
            },
            files={"file": ("combined.wav", audio, "audio/wav")},
            timeout=60,
        )
        check("combined upload returns 201", combined.status_code == 201, str(combined.status_code))
        payload = combined.json() if combined.status_code == 201 else {}
        body = payload.get("meeting", {})
        check("combined upload attaches audio", body.get("hasAudio") is True)
        check("combined upload reports WAV format", body.get("audioContentType") == "audio/wav")
        check("combined upload reports byte size", body.get("audioSizeBytes") == len(audio))
        check("combined upload reports the original filename", body.get("audioOriginalName") == "combined.wav")
        check(
            "combined upload returns the transcript summary",
            (payload.get("importSummary") or {}).get("segmentCount") == 2,
            str(payload.get("importSummary")),
        )
        meeting_id = body.get("id")
        if meeting_id:
            created.append(meeting_id)

        transcript = requests.get(f"{BASE}/meetings/{meeting_id}/transcript", timeout=30).json()
        check("combined upload stores the transcript", transcript["total"] == 2, str(transcript["total"]))
        check(
            "combined transcript keeps the speaker",
            transcript["segments"][0]["speakerName"] == "Upload Tester",
        )
        check(
            "combined transcript keeps measured timing",
            transcript["segments"][0]["timestampsEstimated"] is False,
        )
        stream = requests.get(f"{BASE}/meetings/{meeting_id}/audio", timeout=30)
        check("combined upload streams audio", stream.status_code == 200, str(stream.status_code))
        check(
            "combined upload stream matches the uploaded bytes",
            hashlib.sha256(stream.content).hexdigest() == hashlib.sha256(audio).hexdigest(),
        )
        ranged = requests.get(
            f"{BASE}/meetings/{meeting_id}/audio",
            headers={"Range": "bytes=0-99"},
            timeout=30,
        )
        check("combined upload supports range requests", ranged.status_code == 206, str(ranged.status_code))

        print("== audio-only upload ==")
        audio_only = requests.post(
            f"{BASE}/meetings/upload",
            data={
                "title": "Recording only upload check",
                "starts_at": "2026-12-12T19:10:00",
                "duration_minutes": "1",
                "participants": "[]",
                "auto_transcribe": "false",
            },
            files={"file": ("audio-only.wav", wav_bytes(1), "audio/wav")},
            timeout=60,
        )
        check("audio-only upload returns 201", audio_only.status_code == 201, str(audio_only.status_code))
        only_payload = audio_only.json() if audio_only.status_code == 201 else {}
        only = only_payload.get("meeting", {})
        check("audio-only upload attaches audio", only.get("hasAudio") is True)
        check("audio-only upload has no transcript summary", only_payload.get("importSummary") is None)
        only_id = only.get("id")
        if only_id:
            created.append(only_id)
        only_transcript = requests.get(f"{BASE}/meetings/{only_id}/transcript", timeout=30).json()
        check("audio-only upload has an empty transcript", only_transcript["total"] == 0)
        check(
            "audio-only upload keeps the default owner as participant",
            any(person["email"] == "mehak@firefliesclone.app" for person in only.get("participants", [])),
        )

        print("== validation ==")
        before = total()
        bad_audio = requests.post(
            f"{BASE}/meetings/upload",
            data={"title": "Bad audio check", "starts_at": "2026-12-12T19:20:00"},
            files={"file": ("bad.mp3", b"not audio", "audio/mpeg")},
            timeout=30,
        )
        check("fake MP3 is rejected with 422", bad_audio.status_code == 422, str(bad_audio.status_code))

        bad_transcript = requests.post(
            f"{BASE}/meetings/upload",
            data={
                "title": "Bad transcript check",
                "starts_at": "2026-12-12T19:30:00",
                "format": "vtt",
                "content": "this is not WebVTT",
            },
            files={"file": ("valid.wav", wav_bytes(1), "audio/wav")},
            timeout=30,
        )
        check("invalid VTT is rejected with 422", bad_transcript.status_code == 422, str(bad_transcript.status_code))
        check("failed uploads leave no partial meeting", total() == before, str(total()))

        blank_title = requests.post(
            f"{BASE}/meetings/upload",
            data={"title": "", "starts_at": "2026-12-12T19:40:00"},
            files={"file": ("title.wav", wav_bytes(1), "audio/wav")},
            timeout=30,
        )
        check("blank title is rejected with 422", blank_title.status_code == 422, str(blank_title.status_code))
    finally:
        for meeting_id in created:
            requests.delete(f"{BASE}/meetings/{meeting_id}", timeout=30)
        check("cleanup restores the starting meeting count", total() == baseline, str(total()))

    print()
    print(f"{passed} passed, {failed} failed")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
