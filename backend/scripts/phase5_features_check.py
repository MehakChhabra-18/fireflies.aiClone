"""Live checks for Phase 5: audio upload/range, exports, search and topic filters.

Run against a live backend (uvicorn on port 8000). Creates temporary meetings
and removes them again; the seeded library is only read.
"""

import io
import os
import sys
import wave
from datetime import datetime
from pathlib import Path

import requests

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.config import settings  # noqa: E402

BASE = os.environ.get("MEETLY_API", "http://127.0.0.1:8000/api")
AUDIO_DIR = Path(settings.audio_storage_dir)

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
        handle.writeframes(b"\x00\x00" * 8000 * seconds)
    return buffer.getvalue()


def create_meeting(title: str, email: str) -> dict:
    response = requests.post(
        f"{BASE}/meetings",
        json={
            "title": title,
            "startsAt": "2026-12-11T09:00:00",
            "durationMinutes": 20,
            "participants": [{"name": "Feature Tester", "email": email}],
            "topics": ["feature-check"],
        },
        timeout=30,
    )
    response.raise_for_status()
    return response.json()


def import_vtt(title: str, token: str) -> dict:
    content = f"""WEBVTT

1
00:00:00.000 --> 00:00:08.000
<v Priya Nair>The {token} decision is recorded in this transcript.

2
00:00:08.000 --> 00:00:18.000
<v Daniel Okafor>We will verify audio range requests and exports next.
"""
    response = requests.post(
        f"{BASE}/meetings/import",
        json={
            "title": title,
            "startsAt": "2026-12-11T11:00:00",
            "format": "vtt",
            "content": content,
        },
        timeout=30,
    )
    response.raise_for_status()
    return response.json()["meeting"]


def main() -> int:
    created: list[str] = []
    baseline_audio = len(list(AUDIO_DIR.glob("*"))) if AUDIO_DIR.exists() else 0
    base_total = requests.get(f"{BASE}/meetings?limit=100", timeout=30).json()["total"]
    # Captured before test imports so the seeded summary export has something to read.
    seeded_meeting_id = requests.get(f"{BASE}/meetings?limit=1", timeout=30).json()["items"][0]["id"]

    print("== audio upload, streaming and validation ==")
    meeting = create_meeting("Audio feature check", "feature.audio@example.com")
    created.append(meeting["id"])
    meeting_id = meeting["id"]
    check("new meeting has no audio", meeting["hasAudio"] is False)

    missing = requests.get(f"{BASE}/meetings/{meeting_id}/audio", timeout=30)
    check("audio for a meeting without one returns 404", missing.status_code == 404, str(missing.status_code))

    upload = requests.post(
        f"{BASE}/meetings/{meeting_id}/audio",
        params={"auto_transcribe": "false"},
        files={"file": ("feature.wav", wav_bytes(), "audio/wav")},
        timeout=60,
    )
    check("WAV upload returns 201", upload.status_code == 201, f"({upload.status_code}) {upload.text[:120]}")
    body = upload.json() if upload.status_code == 201 else {}
    check("upload reports hasAudio", body.get("hasAudio") is True)
    check("original name is kept for display", body.get("audioOriginalName") == "feature.wav")
    check("content type is reported for the UI", body.get("audioContentType") == "audio/wav")
    check("size metadata is stored", (body.get("audioSizeBytes") or 0) > 0)
    check("stored file exists on disk", len(list(AUDIO_DIR.glob("*"))) == baseline_audio + 1)

    ranged = requests.get(
        f"{BASE}/meetings/{meeting_id}/audio", headers={"Range": "bytes=0-99"}, timeout=30
    )
    check("range request returns 206", ranged.status_code == 206, str(ranged.status_code))
    check("range response advertises accept-ranges", ranged.headers.get("accept-ranges") == "bytes")
    check("range response is exactly 100 bytes", len(ranged.content) == 100)
    check(
        "content-range names the total size",
        (ranged.headers.get("content-range") or "").endswith(f"/{body.get('audioSizeBytes')}"),
        ranged.headers.get("content-range", ""),
    )

    full = requests.get(f"{BASE}/meetings/{meeting_id}/audio", timeout=30)
    check("full stream returns 200", full.status_code == 200, str(full.status_code))
    check(
        "stream is served as audio",
        (full.headers.get("content-type") or "").startswith("audio/"),
        full.headers.get("content-type", ""),
    )

    bad_ext = requests.post(
        f"{BASE}/meetings/{meeting_id}/audio",
        files={"file": ("notes.txt", b"hello", "text/plain")},
        timeout=30,
    )
    check("non-audio extension is rejected with 422", bad_ext.status_code == 422, str(bad_ext.status_code))

    bad_body = requests.post(
        f"{BASE}/meetings/{meeting_id}/audio",
        files={"file": ("fake.mp3", b"not an mp3", "audio/mpeg")},
        timeout=30,
    )
    check("content sniffing rejects a fake MP3", bad_body.status_code == 422, str(bad_body.status_code))

    limit = int(settings.max_audio_upload_mb) * 1024 * 1024
    oversized = b"RIFF" + b"\x00" * (limit + 4096)
    too_big = requests.post(
        f"{BASE}/meetings/{meeting_id}/audio",
        files={"file": ("huge.wav", oversized, "audio/wav")},
        timeout=180,
    )
    check("uploads above the size limit return 413", too_big.status_code == 413, str(too_big.status_code))
    check(
        "size-limit message states the configured limit",
        str(settings.max_audio_upload_mb) in (too_big.json().get("detail", "") if too_big.headers.get("content-type", "").startswith("application/json") else ""),
        too_big.text[:120],
    )

    removed = requests.delete(f"{BASE}/meetings/{meeting_id}/audio", timeout=30)
    check("removing audio returns 204", removed.status_code == 204, str(removed.status_code))
    check("audio file was deleted from disk", len(list(AUDIO_DIR.glob("*"))) == baseline_audio)
    check(
        "stream after removal returns 404",
        requests.get(f"{BASE}/meetings/{meeting_id}/audio", timeout=30).status_code == 404,
    )

    requests.post(
        f"{BASE}/meetings/{meeting_id}/audio",
        params={"auto_transcribe": "false"},
        files={"file": ("again.wav", wav_bytes(), "audio/wav")},
        timeout=60,
    )
    check("re-upload after removal succeeds", len(list(AUDIO_DIR.glob("*"))) == baseline_audio + 1)

    print("== transcript and summary exports ==")
    imported = import_vtt("Export and search check", "lighthouse")
    created.append(imported["id"])
    imported_id = imported["id"]

    txt = requests.get(f"{BASE}/meetings/{imported_id}/export/transcript?format=txt", timeout=30)
    check("TXT export returns 200", txt.status_code == 200, str(txt.status_code))
    check("TXT export is an attachment", "attachment" in (txt.headers.get("content-disposition") or ""))
    check("TXT export contains the speaker", "Priya Nair:" in txt.text)
    check("TXT export contains the transcript text", "lighthouse decision" in txt.text)

    vtt = requests.get(f"{BASE}/meetings/{imported_id}/export/transcript?format=vtt", timeout=30)
    check("VTT export returns 200", vtt.status_code == 200, str(vtt.status_code))
    check("VTT export starts with WEBVTT", vtt.text.startswith("WEBVTT"))
    check("VTT export has a cue timestamp", "00:00:00.000 --> 00:00:08.000" in vtt.text)
    check("VTT export uses voice tags", "<v Priya Nair>" in vtt.text)

    summary_missing = requests.get(
        f"{BASE}/meetings/{imported_id}/export/summary?format=md", timeout=30
    )
    check("summary export without a summary returns 404", summary_missing.status_code == 404)

    availability = requests.get(
        f"{BASE}/meetings/{imported_id}/export/availability", timeout=30
    ).json()
    check("availability: TXT is offered", availability.get("transcriptTxt") is True)
    check("availability: VTT is offered for measured timing", availability.get("transcriptVtt") is True)
    check("availability: Markdown is not offered without a summary", availability.get("summaryMarkdown") is False)

    seeded_summary = requests.get(
        f"{BASE}/meetings/{seeded_meeting_id}/export/summary?format=md", timeout=30
    )
    check("seeded summary exports as Markdown", seeded_summary.status_code == 200, str(seeded_summary.status_code))
    check("Markdown export contains the title heading", seeded_summary.text.startswith("# "))
    check("Markdown export contains action items", "## Action items" in seeded_summary.text)

    estimated = requests.post(
        f"{BASE}/meetings/import",
        json={
            "title": "Estimated timing export check",
            "startsAt": "2026-12-11T12:00:00",
            "format": "txt",
            "content": "Priya Nair: This transcript has no timing information.\nDaniel Okafor: So a VTT export would be misleading.",
        },
        timeout=30,
    )
    check("plain-text import succeeds", estimated.status_code == 201, str(estimated.status_code))
    estimated_id = estimated.json()["meeting"]["id"]
    created.append(estimated_id)
    estimated_vtt = requests.get(
        f"{BASE}/meetings/{estimated_id}/export/transcript?format=vtt", timeout=30
    )
    check("VTT export refuses estimated timing with 409", estimated_vtt.status_code == 409, str(estimated_vtt.status_code))
    estimated_txt = requests.get(
        f"{BASE}/meetings/{estimated_id}/export/transcript?format=txt", timeout=30
    )
    check("TXT export still works for estimated timing", estimated_txt.status_code == 200)
    check("TXT marks estimated times with ~", "[~0:" in estimated_txt.text or "[~" in estimated_txt.text)

    print("== global search and topic filters ==")
    search = requests.get(f"{BASE}/search", params={"q": "lighthouse"}, timeout=30)
    check("search returns 200", search.status_code == 200, str(search.status_code))
    payload = search.json() if search.status_code == 200 else {}
    check("search finds the imported meeting", imported_id in {item["meetingId"] for item in payload.get("items", [])})
    match_kinds = {
        match["kind"]
        for item in payload.get("items", [])
        if item["meetingId"] == imported_id
        for match in item["matches"]
    }
    check("search reports a transcript match", "transcript" in match_kinds)
    check("search returns a transcript snippet", any(m.get("snippet") for m in payload.get("items", [{}])[0].get("matches", [])))

    by_person = requests.get(f"{BASE}/search", params={"q": "Priya Nair"}, timeout=30).json()
    check("search matches a participant", by_person["total"] >= 1)
    by_title = requests.get(f"{BASE}/search", params={"q": "lighthouse"}, timeout=30).json()
    check("search result carries meeting metadata", bool(by_title["items"]) and "startsAt" in by_title["items"][0])

    empty = requests.get(f"{BASE}/search", params={"q": ""}, timeout=30)
    check("blank search is rejected with 422", empty.status_code == 422, str(empty.status_code))

    filtered = requests.get(f"{BASE}/meetings", params={"topic": "feature-check"}, timeout=30).json()
    check("topic filter returns only matching meetings", filtered["total"] == 1, str(filtered["total"]))
    check("topic filter result is the created meeting", filtered["items"][0]["id"] == meeting_id)

    topics = requests.get(f"{BASE}/topics", timeout=30)
    check("topic directory returns 200", topics.status_code == 200, str(topics.status_code))
    names = {item["name"] for item in topics.json()["items"]}
    check("topic directory includes the test topic", "feature-check" in names)
    check("topic directory counts meetings", all(item["count"] >= 1 for item in topics.json()["items"]))

    print("== cleanup ==")
    for meeting_id in created:
        response = requests.delete(f"{BASE}/meetings/{meeting_id}", timeout=30)
        check(f"deleted temporary meeting {meeting_id[:8]}", response.status_code == 204, str(response.status_code))

    check("audio storage is back to the baseline", len(list(AUDIO_DIR.glob("*"))) == baseline_audio)
    remaining = requests.get(f"{BASE}/meetings?limit=100", timeout=30).json()["total"]
    check("library is back to its starting count", remaining == base_total, str(remaining))

    print()
    print(f"{passed} passed, {failed} failed")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
