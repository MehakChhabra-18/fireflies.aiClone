"""Live end-to-end transcription pipeline check.

Requires the FastAPI server on http://127.0.0.1:8000 and a configured
transcription provider (Groq by default). Uses a real human AMI recording and
verifies that real speech is transcribed, stored, and summarized automatically.
"""

from __future__ import annotations

import io
import os
import sys
import time
import wave
from pathlib import Path

import requests

BASE = os.environ.get("MEETLY_API", "http://127.0.0.1:8000/api")
BACKEND_ROOT = Path(__file__).resolve().parents[1]
REAL_AUDIO = BACKEND_ROOT / "demo_assets" / "ami" / "IN1014_1050.22-1112.23.wav"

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


def total() -> int:
    return requests.get(f"{BASE}/meetings", params={"limit": 100}, timeout=30).json()["total"]


def wav_tone_bytes(seconds: float) -> bytes:
    buffer = io.BytesIO()
    with wave.open(buffer, "wb") as handle:
        handle.setnchannels(1)
        handle.setsampwidth(2)
        handle.setframerate(16000)
        handle.writeframes(b"\x00\x00" * int(16000 * seconds))
    return buffer.getvalue()


def clip_wav_bytes(source: Path, seconds: float) -> bytes:
    with wave.open(str(source), "rb") as handle:
        params = handle.getparams()
        frames = handle.readframes(int(params.framerate * seconds))
    buffer = io.BytesIO()
    with wave.open(buffer, "wb") as out:
        out.setnchannels(params.nchannels)
        out.setsampwidth(params.sampwidth)
        out.setframerate(params.framerate)
        out.writeframes(frames)
    return buffer.getvalue()


def wait_for_finish(meeting_id: str, timeout: float = 240.0) -> dict:
    deadline = time.time() + timeout
    last: dict = {}
    while time.time() < deadline:
        last = requests.get(f"{BASE}/meetings/{meeting_id}", timeout=30).json()
        if last.get("status") != "processing":
            return last
        time.sleep(1)
    raise TimeoutError(f"Meeting {meeting_id} still processing after {timeout}s")


def main() -> int:
    created: list[str] = []
    baseline = total()
    try:
        status_resp = requests.get(f"{BASE}/ai/status", timeout=30)
        check("AI status endpoint returns 200", status_resp.status_code == 200, str(status_resp.status_code))
        status = status_resp.json() if status_resp.status_code == 200 else {}
        transcription = status.get("transcription") or {}
        check(
            "transcription provider is configured",
            bool(transcription.get("configured")),
            str(transcription),
        )
        check(
            "transcription status reports diarization capability honestly",
            transcription.get("diarization") in ("unsupported", "provider-dependent"),
            str(transcription.get("diarization")),
        )
        if not transcription.get("configured"):
            print("  SKIP  live transcription skipped: provider is not configured")
            return 0
        check("real AMI audio fixture exists", REAL_AUDIO.is_file(), str(REAL_AUDIO))

        print("== real audio upload -> transcription -> summary ==")
        with REAL_AUDIO.open("rb") as handle:
            response = requests.post(
                f"{BASE}/meetings/upload",
                data={
                    "title": "ASR live pipeline check — AMI real recording",
                    "starts_at": "2026-12-22T10:00:00",
                    "duration_minutes": "30",
                    "participants": "[]",
                },
                files={"file": (REAL_AUDIO.name, handle, "audio/wav")},
                timeout=120,
            )
        check("audio-only upload returns 201", response.status_code == 201, f"({response.status_code}) {response.text[:200]}")
        if response.status_code != 201:
            return 1
        uploaded = response.json()["meeting"]
        meeting_id = uploaded["id"]
        created.append(meeting_id)
        check("upload response has audio attached", uploaded.get("hasAudio") is True)
        check(
            "upload response shows pipeline processing state",
            uploaded.get("status") == "processing"
            and uploaded.get("processingStage")
            in ("uploaded", "processing", "transcribed", "summarizing", "completed"),
            f"status={uploaded.get('status')} stage={uploaded.get('processingStage')}",
        )
        check(
            "upload response starts with transcription pending/processing",
            uploaded.get("transcriptionStatus") in ("pending", "processing", "completed"),
            str(uploaded.get("transcriptionStatus")),
        )

        started = time.time()
        final = wait_for_finish(meeting_id)
        elapsed = time.time() - started
        print(f"  INFO  pipeline finished in {elapsed:.1f}s")
        check("pipeline reaches processed status", final.get("status") == "processed", str(final.get("status")))
        check("pipeline stage is completed", final.get("processingStage") == "completed", str(final.get("processingStage")))
        check("transcription status completed", final.get("transcriptionStatus") == "completed", str(final.get("transcriptionStatus")))
        check("summary status completed", final.get("summaryStatus") == "completed", str(final.get("summaryStatus")))
        check("provider recorded", bool(final.get("transcriptionProvider")), str(final.get("transcriptionProvider")))
        check("detected language recorded", bool(final.get("transcriptionLanguage")), str(final.get("transcriptionLanguage")))
        check(
            "audio duration is measured and realistic",
            isinstance(final.get("audioDurationSeconds"), (int, float))
            and 55 <= float(final["audioDurationSeconds"]) <= 70,
            str(final.get("audioDurationSeconds")),
        )
        check(
            "meeting duration updated from the recording",
            final.get("durationMinutes") == 1 or final.get("durationMinutes") == 2,
            str(final.get("durationMinutes")),
        )

        transcript = requests.get(f"{BASE}/meetings/{meeting_id}/transcript", timeout=30).json()
        segments = transcript.get("segments") or []
        check("real transcript segments were stored", transcript.get("total", 0) >= 5, str(transcript.get("total")))
        check("every segment belongs to the meeting", all(s["id"] for s in segments))
        check("segments are ordered by sequence", [s["sequence"] for s in segments] == sorted(s["sequence"] for s in segments))
        check("segments have real (not estimated) timings", all(s["timestampsEstimated"] is False for s in segments))
        check("segments have non-empty integer timestamps", all(isinstance(s["startSeconds"], int) and isinstance(s["endSeconds"], int) and s["endSeconds"] > s["startSeconds"] >= 0 for s in segments))
        check("segments have a speaker label", all(bool((s.get("speakerName") or "").strip()) for s in segments))
        full_text = " ".join(s["text"] for s in segments).lower()
        check("transcript contains words actually spoken in the AMI audio", "master machine" in full_text, full_text[:200])

        summary_resp = requests.get(f"{BASE}/meetings/{meeting_id}/summary", timeout=30)
        check("AI summary was generated automatically", summary_resp.status_code == 200, str(summary_resp.status_code))
        if summary_resp.status_code == 200:
            summary = summary_resp.json()
            check("summary has content from the AI pipeline", len(summary.get("content") or "") >= 20)
            check("summary records the generating model", bool(summary.get("generatedBy")), str(summary.get("generatedBy")))
        actions = requests.get(f"{BASE}/meetings/{meeting_id}/action-items", timeout=30).json()
        topics = requests.get(f"{BASE}/meetings/{meeting_id}/topics", timeout=30).json()
        check("action-items endpoint works for the transcribed meeting", actions.get("meetingId") == meeting_id)
        check("topics endpoint works for the transcribed meeting", topics.get("meetingId") == meeting_id)

        refreshed = requests.get(f"{BASE}/meetings/{meeting_id}", timeout=30).json()
        check(
            "completed status survives a refresh",
            refreshed.get("status") == "processed"
            and refreshed.get("transcriptionStatus") == "completed"
            and refreshed.get("summaryStatus") == "completed",
        )
        transcript_again = requests.get(f"{BASE}/meetings/{meeting_id}/transcript", timeout=30).json()
        check("transcript survives a refresh", transcript_again.get("total") == transcript.get("total"))
        retry_done = requests.post(f"{BASE}/meetings/{meeting_id}/transcription/retry", timeout=30)
        check("retrying a completed pipeline is rejected with 409", retry_done.status_code == 409, str(retry_done.status_code))

        print("== attach recording to an existing meeting ==")
        meeting_resp = requests.post(
            f"{BASE}/meetings",
            json={
                "title": "ASR live attach check",
                "startsAt": "2026-12-22T11:00:00",
                "durationMinutes": 30,
                "participants": [{"name": "Attach Tester", "email": "attach.tester@example.com"}],
            },
            timeout=30,
        )
        check("manual meeting created for attach test", meeting_resp.status_code == 201, str(meeting_resp.status_code))
        attach_id = meeting_resp.json()["id"]
        created.append(attach_id)
        clip = clip_wav_bytes(REAL_AUDIO, 12.0)
        attach_resp = requests.post(
            f"{BASE}/meetings/{attach_id}/audio",
            files={"file": ("ami-clip.wav", clip, "audio/wav")},
            timeout=120,
        )
        check("audio attach returns 201", attach_resp.status_code == 201, f"({attach_resp.status_code}) {attach_resp.text[:200]}")
        attach_final = wait_for_finish(attach_id)
        check("attached recording is transcribed and summarized automatically", attach_final.get("status") == "processed" and attach_final.get("processingStage") == "completed", str(attach_final.get("status")))
        attach_transcript = requests.get(f"{BASE}/meetings/{attach_id}/transcript", timeout=30).json()
        check("attached recording produced a real transcript", attach_transcript.get("total", 0) >= 1 and any(s["timestampsEstimated"] is False for s in attach_transcript.get("segments", [])))
        attach_summary = requests.get(f"{BASE}/meetings/{attach_id}/summary", timeout=30)
        check("attached recording summary generated", attach_summary.status_code == 200)

        print("== failure + retry ==")
        short_audio = wav_tone_bytes(0.05)
        failure_resp = requests.post(
            f"{BASE}/meetings/upload",
            data={
                "title": "ASR live failure check",
                "starts_at": "2026-12-22T12:00:00",
                "duration_minutes": "1",
                "participants": "[]",
            },
            files={"file": ("too-short.wav", short_audio, "audio/wav")},
            timeout=120,
        )
        check("too-short audio upload still returns 201", failure_resp.status_code == 201, str(failure_resp.status_code))
        fail_id = failure_resp.json()["meeting"]["id"] if failure_resp.status_code == 201 else ""
        if fail_id:
            created.append(fail_id)
            failed_meeting = wait_for_finish(fail_id)
            check("transcription failure is persisted", failed_meeting.get("status") == "failed" and failed_meeting.get("transcriptionStatus") == "failed" and failed_meeting.get("processingStage") == "failed")
            check("failure records the stage", failed_meeting.get("processingErrorStage") == "transcription", str(failed_meeting.get("processingErrorStage")))
            check("failure explains why", "too short" in (failed_meeting.get("transcriptionError") or "").lower(), str(failed_meeting.get("transcriptionError")))
            check("failed transcription created no transcript", requests.get(f"{BASE}/meetings/{fail_id}/transcript", timeout=30).json().get("total") == 0)
            check("failed transcription did not create a summary", requests.get(f"{BASE}/meetings/{fail_id}/summary", timeout=30).status_code == 404)
            retry_resp = requests.post(f"{BASE}/meetings/{fail_id}/transcription/retry", timeout=30)
            check("failed pipeline can be retried", retry_resp.status_code == 200, f"({retry_resp.status_code}) {retry_resp.text[:200]}")
            retried_final = wait_for_finish(fail_id)
            check("retry fails safely again without partial data", retried_final.get("status") == "failed" and requests.get(f"{BASE}/meetings/{fail_id}/transcript", timeout=30).json().get("total") == 0)

        print("== existing transcript import still works ==")
        import_resp = requests.post(
            f"{BASE}/meetings/import",
            json={
                "title": "ASR regression import check",
                "startsAt": "2026-12-22T13:00:00",
                "format": "vtt",
                "content": "WEBVTT\n\n00:00:00.000 --> 00:00:02.000\n<v Import Tester>Existing transcript import still works.\n",
            },
            timeout=30,
        )
        check("transcript import returns 201", import_resp.status_code == 201, str(import_resp.status_code))
        if import_resp.status_code == 201:
            import_id = import_resp.json()["meeting"]["id"]
            created.append(import_id)
            imported = import_resp.json()["meeting"]
            check("imported meeting is not marked as pipeline processing", imported.get("status") == "processed" and imported.get("processingStage") is None)
            check("imported transcript is stored", requests.get(f"{BASE}/meetings/{import_id}/transcript", timeout=30).json().get("total") == 1)
    except Exception as exc:  # noqa: BLE001 - report live failures clearly
        check(f"unexpected test error: {type(exc).__name__}: {exc}", False)
    finally:
        for meeting_id in created:
            requests.delete(f"{BASE}/meetings/{meeting_id}", timeout=30)
        check("cleanup restores the starting meeting count", total() == baseline, str(total()))

    print()
    print(f"{passed} passed, {failed} failed")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
