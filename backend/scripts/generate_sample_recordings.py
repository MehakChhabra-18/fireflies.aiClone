"""Generate three original TTS sample recordings plus a matching manifest.

The audio is synthesized locally with the Windows SAPI voices (David / Zira).
It is deliberately labelled as a synthetic sample, not a Google Meet recording.
The manifest is consumed by app.database.seed_recordings, so the transcript
timestamps always match the generated WAV files.

Run from backend/:
    .\\.venv\\Scripts\\python.exe scripts\\generate_sample_recordings.py
"""

from __future__ import annotations

import json
import subprocess
import tempfile
import wave
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parents[1]
ASSET_DIR = BACKEND_ROOT / "assets" / "sample_meetings"
TTS_DIR = Path(tempfile.gettempdir()) / "fireflies_tts"
SAMPLE_RATE = 16000
SILENCE_SECONDS = 0.35
SOURCE = "Synthetic TTS sample generated locally with Microsoft SAPI. Not a Google Meet recording."

VOICES = {
    "Priya Nair": ("Microsoft Zira Desktop", 0),
    "Daniel Okafor": ("Microsoft David Desktop", 0),
    "Sofia Almeida": ("Microsoft Zira Desktop", 2),
    "Grace Whitfield": ("Microsoft Zira Desktop", 0),
    "Marcus Webb": ("Microsoft David Desktop", -1),
    "Ananya Rao": ("Microsoft Zira Desktop", 2),
    "Rahul Verma": ("Microsoft David Desktop", -2),
}

PARTICIPANTS = {
    "Priya Nair": ("priya.nair@firefliesclone.app", "Engineering Manager", "host"),
    "Daniel Okafor": ("daniel.okafor@firefliesclone.app", "Backend Engineer", None),
    "Sofia Almeida": ("sofia.almeida@firefliesclone.app", "QA Engineer", None),
    "Grace Whitfield": ("grace.whitfield@firefliesclone.app", "Client Success Lead", "host"),
    "Marcus Webb": ("marcus.webb@northwind-retail.com", "Operations Director", None),
    "Ananya Rao": ("ananya.rao@firefliesclone.app", "Product Manager", None),
    "Rahul Verma": ("rahul.verma@firefliesclone.app", "Platform Engineer", None),
}


def _person(name: str) -> dict[str, str | None]:
    email, title, role = PARTICIPANTS[name]
    return {"name": name, "email": email, "title": title, "role": role}


MEETINGS = [
    {
        "key": "project-planning-recording",
        "title": "Project Planning — Atlas Release",
        "starts_at": "2026-12-12T10:00:00",
        "duration_minutes": 2,
        "description": (
            "Synthetic TTS sample recording (not a Google Meet recording). The team locks the "
            "Atlas release milestones, owners, delivery dates and the main delivery risk."
        ),
        "participants": [_person("Priya Nair"), _person("Daniel Okafor"), _person("Sofia Almeida")],
        "topics": ["release planning", "milestones", "ownership", "delivery risk"],
        "summary": {
            "content": (
                "The team agreed a staging freeze on Friday, a client demo on Tuesday and production "
                "rollout the following Thursday. Daniel owns the retry queue and rollback script; Sofia "
                "owns regression and the release checklist. The EU tax change stays behind a feature "
                "flag until legal confirms the rates."
            ),
            "key_points": (
                "- Staging freeze Friday, client demo Tuesday, production rollout Thursday.\n"
                "- Daniel owns the retry queue and rollback script.\n"
                "- Sofia owns regression, smoke tests and the release checklist.\n"
                "- The EU tax change stays behind a feature flag until legal confirms."
            ),
            "decisions": (
                "- Freeze staging on Friday and keep the demo on the current tax rates.\n"
                "- Keep the tax change behind a flag and roll it out after legal confirmation.\n"
                "- Reserve two points for support escalations during the release."
            ),
            "next_steps": (
                "Mehak confirms the EU legal guidance by Wednesday. Daniel posts a daily release status. "
                "Sofia shares smoke-test results by Monday and adds the tax flag check to regression."
            ),
        },
        "action_items": [
            {"title": "Confirm the EU tax guidance", "assignee": "Mehak Sharma", "due": "2026-12-16", "status": "open", "description": "Legal confirmation before the tax change is enabled."},
            {"title": "Finish the retry queue and rollback script", "assignee": "Daniel Okafor", "due": "2026-12-18", "status": "in_progress", "description": "Ready for the Friday staging freeze."},
            {"title": "Prepare smoke tests for three checkout paths", "assignee": "Sofia Almeida", "due": "2026-12-15", "status": "open", "description": "Highest-risk paths for the Atlas release."},
            {"title": "Add the tax flag check to regression", "assignee": "Sofia Almeida", "due": "2026-12-17", "status": "open", "description": "Prevent the flag from being missed in the release suite."},
            {"title": "Post the daily release status", "assignee": "Daniel Okafor", "due": "2026-12-15", "status": "open", "description": "Every morning in the release channel."},
        ],
        "lines": [
            ("Priya Nair", "Thanks everyone for joining the Atlas release planning meeting. Today we need to lock the milestones, owners, and delivery dates for the next four weeks."),
            ("Daniel Okafor", "The migration service is ready for staging. I need two more days to finish the retry queue and the rollback script."),
            ("Sofia Almeida", "QA can start regression on Thursday if staging is stable. The checkout suite takes about forty minutes, so I will run it overnight."),
            ("Priya Nair", "Let us commit to the staging freeze on Friday, the client demo on Tuesday, and production rollout the following Thursday."),
            ("Daniel Okafor", "I will own the retry queue and the rollback script. Sofia owns the regression run and the release checklist."),
            ("Sofia Almeida", "I will also prepare the smoke tests for the three highest-risk checkout paths and share the results by Monday."),
            ("Priya Nair", "The main risk is the EU tax rate change. Mehak, can you confirm the legal guidance by Wednesday?"),
            ("Daniel Okafor", "If the tax guidance slips, we can keep the feature behind a flag and roll it out after the demo."),
            ("Priya Nair", "Agreed. We will keep the tax change behind a flag, and the demo will use the current rates."),
            ("Sofia Almeida", "I will add the flag check to the regression suite so we do not miss it."),
            ("Priya Nair", "Great. To summarize: staging freeze Friday, demo Tuesday, production Thursday, and the tax change behind a flag until legal confirms."),
            ("Daniel Okafor", "I will post the daily status update in the release channel every morning."),
        ],
    },
    {
        "key": "client-discussion-recording",
        "title": "Client Discussion — Northwind Rollout",
        "starts_at": "2026-12-11T15:00:00",
        "duration_minutes": 2,
        "description": (
            "Synthetic TTS sample recording (not a Google Meet recording). Requirements, pricing, "
            "downtime concerns and the support plan for the Northwind store rollout."
        ),
        "participants": [_person("Grace Whitfield"), _person("Marcus Webb"), _person("Ananya Rao")],
        "topics": ["client rollout", "pricing", "support", "store downtime"],
        "summary": {
            "content": (
                "Northwind accepted the three-wave rollout and the current pricing for the first "
                "twenty-eight stores. The main constraint is no more than five minutes of till downtime, "
                "so firmware updates run one till at a time outside peak hours. A dedicated seven-to-seven "
                "support channel and weekly adoption reports are included. The returns wording must be "
                "approved before the receipt change goes live."
            ),
            "key_points": (
                "- Three-wave rollout accepted; pricing covers the first twenty-eight stores.\n"
                "- Tills must not be offline for more than five minutes at a time.\n"
                "- Dedicated seven-to-seven support and weekly adoption reports.\n"
                "- Returns wording must be approved before the receipt change."
            ),
            "decisions": (
                "- Roll out in three waves with firmware updates one till at a time.\n"
                "- Staff a dedicated support channel from seven in the morning to seven at night.\n"
                "- Send a weekly adoption report with activation, transactions and support tickets.\n"
                "- Hold the receipt change until the returns wording is approved."
            ),
            "next_steps": (
                "Mehak sends the legacy store id list by Monday. Grace circulates written notes and books "
                "a fifteen-minute check-in for the first wave. Marcus sends the approved returns wording "
                "before the receipt change."
            ),
        },
        "action_items": [
            {"title": "Send the legacy store id list", "assignee": "Mehak Sharma", "due": "2026-12-15", "status": "open", "description": "Four stores whose ids do not match the new numbering."},
            {"title": "Circulate the written rollout notes", "assignee": "Grace Whitfield", "due": "2026-12-13", "status": "done", "description": "To both the Northwind and delivery teams."},
            {"title": "Book the wave-one check-in", "assignee": "Grace Whitfield", "due": "2026-12-15", "status": "open", "description": "Fifteen minutes to confirm the first wave."},
            {"title": "Set up the dedicated support channel", "assignee": "Ananya Rao", "due": "2026-12-16", "status": "open", "description": "Seven-to-seven coverage and an on-call number."},
            {"title": "Send the weekly adoption report template", "assignee": "Ananya Rao", "due": "2026-12-17", "status": "open", "description": "Activation, transaction volume and support tickets."},
            {"title": "Send the approved returns wording", "assignee": "Marcus Webb", "due": "2026-12-14", "status": "open", "description": "Required before the receipt change."},
        ],
        "lines": [
            ("Grace Whitfield", "Thanks for making time, Marcus. We want to align on the Northwind rollout requirements, pricing, and the support plan."),
            ("Marcus Webb", "Our main concern is store downtime. We cannot afford more than five minutes per till during trading hours."),
            ("Ananya Rao", "The firmware update takes about four minutes per terminal, and we will run it one till at a time, outside peak hours."),
            ("Marcus Webb", "That works. We also need the returns policy wording approved before the receipt change goes live."),
            ("Grace Whitfield", "We can include the approved wording in the rollout pack. The current pricing covers the first twenty-eight stores, with the remaining fourteen in the next wave."),
            ("Marcus Webb", "The pricing is acceptable if the support channel is staffed from seven in the morning to seven at night during the rollout."),
            ("Ananya Rao", "We will set up a dedicated support channel and an on-call number printed on the till card."),
            ("Marcus Webb", "Please send the legacy store id list so our operations team can correct the records before the firmware visit."),
            ("Grace Whitfield", "Mehak will send the list by Monday. I will circulate the written notes and book a fifteen-minute check-in for the first wave."),
            ("Marcus Webb", "One more thing: can we get a weekly adoption report during the rollout?"),
            ("Ananya Rao", "Yes, we will send a weekly report with activation, transaction volume, and support tickets."),
            ("Grace Whitfield", "To confirm: three waves, firmware one till at a time, dedicated support, weekly reports, and the returns wording before the receipt change."),
        ],
    },
    {
        "key": "technical-team-recording",
        "title": "Technical Team Meeting — Sprint 24",
        "starts_at": "2026-12-10T11:00:00",
        "duration_minutes": 2,
        "description": (
            "Synthetic TTS sample recording (not a Google Meet recording). Bug triage, the duplicate-charge "
            "fix, sprint scope and the partitioned-queue migration."
        ),
        "participants": [_person("Daniel Okafor"), _person("Rahul Verma"), _person("Sofia Almeida"), _person("Priya Nair")],
        "topics": ["bug triage", "idempotency", "sprint planning", "dead-letter queue"],
        "summary": {
            "content": (
                "The sprint goal is no duplicate charges and a replayable dead-letter path. Daniel owns "
                "consumer idempotency and the schema change log; Sofia owns the duplicate-charge test, the "
                "animation fix and the shadow-comparison check; Rahul owns the partitioned queue and the "
                "dead-letter dashboard. Two points are reserved for support escalations. The dual-write "
                "window runs forty-eight hours with hourly row-count and hash comparisons before reads flip."
            ),
            "key_points": (
                "- Sprint goal: no duplicate charges and a replayable dead-letter path.\n"
                "- Duplicate charges came from retrying with a reused idempotency key.\n"
                "- The partitioned queue and dead-letter dashboard are in scope.\n"
                "- A forty-eight-hour shadow comparison gates the read flip."
            ),
            "decisions": (
                "- Store the idempotency key before the network call and check it in the consumer.\n"
                "- Fix the flaky toast test by waiting for the animation, not by adding a sleep.\n"
                "- Reserve two points for support escalations.\n"
                "- Keep the old write path behind a flag during the shadow comparison."
            ),
            "next_steps": (
                "Daniel takes consumer idempotency and the schema change log. Sofia adds duplicate-charge "
                "and dead-letter tests. Rahul publishes the partitioned-queue migration and dead-letter "
                "dashboard. The shadow comparison runs for forty-eight hours before reads flip."
            ),
        },
        "action_items": [
            {"title": "Fix duplicate-charge idempotency", "assignee": "Daniel Okafor", "due": "2026-12-18", "status": "in_progress", "description": "Store the key before the network call and check it in the consumer."},
            {"title": "Fix the toast timing assertion", "assignee": "Sofia Almeida", "due": "2026-12-15", "status": "open", "description": "Wait for the animation instead of adding a sleep."},
            {"title": "Add duplicate-charge and dead-letter tests", "assignee": "Sofia Almeida", "due": "2026-12-17", "status": "open", "description": "Cover the replay path and the consumer quarantine."},
            {"title": "Build the partitioned queue migration", "assignee": "Rahul Verma", "due": "2026-12-19", "status": "open", "description": "Four partitions keyed by workspace id."},
            {"title": "Build the dead-letter dashboard", "assignee": "Rahul Verma", "due": "2026-12-18", "status": "open", "description": "Alert above fifty events per minute and a replay runbook."},
            {"title": "Run the forty-eight-hour shadow comparison", "assignee": "Daniel Okafor", "due": "2026-12-20", "status": "open", "description": "Hourly row counts and hash comparisons before the read flip."},
        ],
        "lines": [
            ("Daniel Okafor", "Let us review the open bugs and decide what goes into this sprint. The highest priority is the duplicate charge incident from yesterday."),
            ("Rahul Verma", "The duplicate charges came from a retry that reused the same idempotency key after the first request timed out. The fix is to store the key before the network call and check it in the consumer."),
            ("Sofia Almeida", "I can reproduce it with the staging fixture. The regression test fails about one in twenty runs because the toast animation is not finished when we assert."),
            ("Daniel Okafor", "Let us fix the test by waiting for the animation, not by adding a sleep. Sofia, can you own that?"),
            ("Sofia Almeida", "Yes. I will also add a test for the duplicate charge path and the dead-letter replay."),
            ("Rahul Verma", "For sprint planning, I want to include the partitioned queue migration and the dead-letter dashboard. That is about eight points."),
            ("Daniel Okafor", "I will take the consumer idempotency ticket and the schema change log. Priya, can we reserve two points for support escalations?"),
            ("Priya Nair", "Yes, reserve two points. The sprint goal is no duplicate charges and a replayable dead-letter path."),
            ("Rahul Verma", "The main technical risk is the dual-write window. We need hourly row counts and hash comparisons before we flip reads."),
            ("Daniel Okafor", "Agreed. We will run the shadow comparison for forty-eight hours and keep the old path behind a feature flag."),
            ("Sofia Almeida", "I will add the shadow comparison output to the release checklist and verify it before the flip."),
            ("Priya Nair", "Good. Let us summarize: duplicate charge fix, idempotency tests, partitioned queue, dead-letter dashboard, and a forty-eight-hour shadow comparison."),
        ],
    },
]


def _escape_ps(text: str) -> str:
    return text.replace("'", "''")


def _synthesize(text: str, voice: str, rate: int, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    ps = (
        "Add-Type -AssemblyName System.Speech; "
        "$s = New-Object System.Speech.Synthesis.SpeechSynthesizer; "
        f"$s.SelectVoice('{_escape_ps(voice)}'); "
        f"$s.Rate = {rate}; "
        "$f = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(16000,"
        "[System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen,"
        "[System.Speech.AudioFormat.AudioChannel]::Mono); "
        f"$s.SetOutputToWaveFile('{_escape_ps(str(path))}', $f); "
        f"$s.Speak('{_escape_ps(text)}'); "
        "$s.SetOutputToNull(); $s.Dispose()"
    )
    result = subprocess.run(
        ["powershell", "-NoProfile", "-NonInteractive", "-Command", ps],
        capture_output=True,
        text=True,
    )
    if result.returncode != 0 or not path.exists():
        raise RuntimeError(f"TTS failed for {path.name}: {result.stderr.strip()[:400]}")


def _read_wav(path: Path) -> tuple[wave._wave_params, bytes]:  # type: ignore[attr-defined]
    with wave.open(str(path), "rb") as source:
        params = source.getparams()
        frames = source.readframes(source.getnframes())
    return params, frames


def build() -> dict:
    ASSET_DIR.mkdir(parents=True, exist_ok=True)
    TTS_DIR.mkdir(parents=True, exist_ok=True)
    manifest = {"source": SOURCE, "meetings": []}

    for meeting in MEETINGS:
        key = meeting["key"]
        segments = []
        cursor = 0.0
        silence_frames = b"\x00\x00" * int(SAMPLE_RATE * SILENCE_SECONDS)
        output_frames: list[bytes] = []
        params = None

        for index, (speaker, text) in enumerate(meeting["lines"]):
            voice, rate = VOICES[speaker]
            line_path = TTS_DIR / f"{key}-{index:02d}.wav"
            _synthesize(text, voice, rate, line_path)
            line_params, frames = _read_wav(line_path)
            if params is None:
                params = line_params
            if line_params.framerate != SAMPLE_RATE or line_params.nchannels != 1:
                raise RuntimeError(f"Unexpected TTS format for {line_path}: {line_params}")

            duration = len(frames) / (line_params.sampwidth * line_params.nchannels * line_params.framerate)
            start = round(cursor)
            end = max(start + 1, round(cursor + duration))
            segments.append({"speaker": speaker, "start": start, "end": end, "text": text})
            output_frames.append(frames)
            output_frames.append(silence_frames)
            cursor += duration + SILENCE_SECONDS

        if params is None:
            raise RuntimeError(f"No lines for {key}")
        audio_path = ASSET_DIR / f"{key}.wav"
        with wave.open(str(audio_path), "wb") as target:
            target.setnchannels(1)
            target.setsampwidth(params.sampwidth)
            target.setframerate(params.framerate)
            target.writeframes(b"".join(output_frames))

        meeting["audio_asset"] = audio_path.name
        meeting["audio_original_name"] = f"{key}-tts.wav"
        meeting["segments"] = segments
        meeting["audio_duration_seconds"] = round(cursor - SILENCE_SECONDS, 2)
        manifest["meetings"].append(meeting)
        print(f"{key}: {meeting['audio_duration_seconds']}s, {len(segments)} segments, {audio_path.stat().st_size} bytes")

    manifest_path = ASSET_DIR / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"manifest: {manifest_path}")
    return manifest


if __name__ == "__main__":
    build()
