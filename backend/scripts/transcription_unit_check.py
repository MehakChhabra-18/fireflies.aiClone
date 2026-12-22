"""Offline checks for transcription parsing, ffmpeg chunking and pipeline state.

Uses an isolated temporary SQLite database and audio folder, and mocks the
provider/network and AI summary function. Does not require the API server.
"""

from __future__ import annotations

import json
import os
import tempfile
import wave
from datetime import datetime
from pathlib import Path

_TMP = tempfile.TemporaryDirectory(prefix="meetly-asr-unit-")
_TMP_PATH = Path(_TMP.name)
os.environ["DATABASE_URL"] = f"sqlite:///{(_TMP_PATH / 'unit.db').as_posix()}"
os.environ["AUDIO_STORAGE_DIR"] = str(_TMP_PATH / "audio")
os.environ["AUTO_TRANSCRIBE_UPLOADS"] = "true"
os.environ["TRANSCRIPTION_PROVIDER"] = "groq"

import sys  # noqa: E402

BACKEND_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_ROOT))

from app.core.config import settings  # noqa: E402
from app.database.session import SessionLocal, engine, init_db  # noqa: E402
from app.models import ActionItem, Meeting, Summary, TranscriptSegment, User  # noqa: E402
from app.services import ai_service, processing_pipeline, transcription_service  # noqa: E402
from app.services.errors import AIGenerationError  # noqa: E402
from app.services.transcription_service import (  # noqa: E402
    UNKNOWN_SPEAKER,
    TranscriptionError,
    TranscriptionResult,
    TranscriptionSegment,
)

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


print("== provider payload parsing ==")
payload = {
    "duration": 12.5,
    "language": "English",
    "segments": [
        {"start": 0.2, "end": 2.8, "text": " Hello there. ", "speaker": "A"},
        {"start": 3.0, "end": 5.2, "text": "General Kenobi.", "speaker": "B"},
        {"start": 6.0, "end": 7.0, "text": "Back again.", "speaker": "A"},
    ],
}
segments, duration, language, diarized = transcription_service._parse_provider_payload(
    payload, provider="test", offset=10.0
)
check("segment count parsed", len(segments) == 3, str(len(segments)))
check("timestamps are offset", segments[0].start == 10.2 and segments[0].end == 12.8)
check("speaker values normalized by appearance", [s.speaker for s in segments] == ["Speaker 1", "Speaker 2", "Speaker 1"])
check("provider duration/language parsed", duration == 12.5 and language == "English")
check("diarized flag is true when provider returns speakers", diarized is True)

no_speaker_payload = {
    "duration": 2.0,
    "segments": [{"start": 0, "end": 2, "text": "No labels here"}],
}
segments2, _, _, diarized2 = transcription_service._parse_provider_payload(
    no_speaker_payload, provider="groq", offset=0.0
)
check("missing provider speakers stay unlabeled", segments2[0].speaker is None)
check("diarized flag is false without speaker fields", diarized2 is False)

text_only_payload = {"text": "Text only reply", "duration": 3.0}
segments3, _, _, _ = transcription_service._parse_provider_payload(
    text_only_payload, provider="test", offset=5.0
)
check("text-only payload becomes one segment", len(segments3) == 1 and segments3[0].start == 5.0 and segments3[0].end == 8.0)

print("== transcript row mapping ==")
row_source = TranscriptionResult(
    segments=[
        TranscriptionSegment(start=1.6, end=4.2, text="  spaced   words ", speaker=None),
        TranscriptionSegment(start=4.4, end=4.6, text="tiny", speaker="Speaker 2"),
        TranscriptionSegment(start=5.0, end=6.0, text="   ", speaker=None),
    ],
    duration_seconds=6.0,
    language="English",
    provider="test:model",
)
rows = processing_pipeline._to_transcript_rows("meeting-1", row_source)
check("blank segment skipped", len(rows) == 2, str(len(rows)))
check("sequence is contiguous", [r.sequence for r in rows] == [1, 2])
check("unknown speaker is honest", rows[0].speaker_name == UNKNOWN_SPEAKER and rows[0].participant_id is None)
check("whitespace is collapsed", rows[0].text == "spaced words")
check("timestamps rounded to integers with minimum length", rows[0].start_seconds == 2 and rows[0].end_seconds == 4 and rows[1].end_seconds >= rows[1].start_seconds + 1)
check("measured timing flag is false", all(r.timestamps_estimated is False for r in rows))

print("== provider request + error mapping ==")


class FakeResponse:
    def __init__(self, status: int, payload: object | None = None, text: str = "") -> None:
        self.status_code = status
        self._payload = payload
        self.text = text or (json.dumps(payload) if payload is not None else "")

    def json(self) -> object:
        if self._payload is None:
            raise ValueError("not json")
        return self._payload


probe = _TMP_PATH / "probe.wav"
with wave.open(str(probe), "wb") as handle:
    handle.setnchannels(1)
    handle.setsampwidth(2)
    handle.setframerate(8000)
    handle.writeframes(b"\x00\x00" * 8000)

chunk = transcription_service._PreparedChunk(path=probe, offset_seconds=0.0, content_type="audio/wav")
config = transcription_service._ProviderConfig(
    name="test", model="whisper-test", base_url="https://provider.invalid/v1", api_key="secret-key"
)
calls: list[dict[str, object]] = []
responses = [
    FakeResponse(429, text="rate limited"),
    FakeResponse(200, payload={"text": "ok", "duration": 1, "segments": [{"start": 0, "end": 1, "text": "ok"}]}),
]
sleeps: list[float] = []
original_post = transcription_service.requests.post
original_sleep = transcription_service.time.sleep


def fake_post(url, *, headers, data, files, timeout):  # noqa: ANN001
    calls.append({"url": url, "headers": headers, "data": data, "files": files, "timeout": timeout})
    return responses.pop(0)


transcription_service.requests.post = fake_post  # type: ignore[assignment]
transcription_service.time.sleep = lambda seconds: sleeps.append(seconds)  # type: ignore[assignment]
try:
    payload_out = transcription_service._request_chunk(config, chunk, timeout=15)
finally:
    transcription_service.requests.post = original_post  # type: ignore[assignment]
    transcription_service.time.sleep = original_sleep  # type: ignore[assignment]

check("request retries 429 once then succeeds", len(calls) == 2 and payload_out["text"] == "ok")
check("retry waited before second attempt", sleeps == [2])
check("request URL is /audio/transcriptions", str(calls[0]["url"]).endswith("/v1/audio/transcriptions") and not str(calls[0]["url"]).endswith("//audio/transcriptions"))
check("request sends bearer auth", calls[0]["headers"] == {"Authorization": "Bearer secret-key"})
check(
    "request asks for verbose_json segment timestamps",
    calls[0]["data"]["model"] == "whisper-test"
    and calls[0]["data"]["response_format"] == "verbose_json"
    and calls[0]["data"]["timestamp_granularities[]"] == "segment",
)
check("api key is not placed in form data", "secret-key" not in json.dumps(calls[0]["data"]))

calls.clear()
responses = [FakeResponse(401, text="bad key")]
transcription_service.requests.post = fake_post  # type: ignore[assignment]
try:
    try:
        transcription_service._request_chunk(config, chunk, timeout=15)
        check("401 raises a clear error", False)
    except TranscriptionError as exc:
        check("401 raises a clear key error", "rejected the API key" in exc.message and len(calls) == 1, exc.message)
finally:
    transcription_service.requests.post = original_post  # type: ignore[assignment]

saved_vectormind = settings.transcription_api_key
saved_groq = settings.groq_api_key
settings.transcription_api_key = ""
settings.groq_api_key = ""
try:
    try:
        transcription_service._config()
        check("missing provider key is rejected", False)
    except TranscriptionError as exc:
        check("missing provider key names env vars", "TRANSCRIPTION_API_KEY" in exc.message, exc.message)
finally:
    settings.transcription_api_key = saved_vectormind
    settings.groq_api_key = saved_groq

print("== ffmpeg conversion + chunking ==")
noise_file = _TMP_PATH / "noise.wav"
with wave.open(str(noise_file), "wb") as handle:
    handle.setnchannels(1)
    handle.setsampwidth(2)
    handle.setframerate(16000)
    frames = bytearray()
    block = os.urandom(16000 * 2)
    for _ in range(90):
        frames.extend(block)
    handle.writeframes(bytes(frames))

saved_max_mb = settings.transcription_max_upload_mb
saved_chunk = settings.transcription_chunk_seconds
saved_max_minutes = settings.transcription_max_minutes
settings.transcription_max_upload_mb = 1
settings.transcription_chunk_seconds = 30
settings.transcription_max_minutes = 10
chunk_dir = _TMP_PATH / "chunks"
chunk_dir.mkdir(parents=True, exist_ok=True)
try:
    chunks = transcription_service._prepare_chunks(noise_file, chunk_dir)
finally:
    settings.transcription_max_upload_mb = saved_max_mb
    settings.transcription_chunk_seconds = saved_chunk
    settings.transcription_max_minutes = saved_max_minutes
check("large audio is converted/chunked", len(chunks) >= 3, str(len(chunks)))
check("chunk offsets increase", all(b.offset_seconds > a.offset_seconds for a, b in zip(chunks, chunks[1:])))
check("chunks fit provider limit", all(c.path.stat().st_size <= 1024 * 1024 for c in chunks))

print("== background pipeline state ==")
init_db()
db = SessionLocal()
owner = db.query(User).first()
if owner is None:
    owner = User(email="unit@example.com", name="Unit Tester")
    db.add(owner)
    db.commit()
    db.refresh(owner)
audio_dir = Path(settings.audio_storage_dir)
audio_dir.mkdir(parents=True, exist_ok=True)


def make_meeting(title: str) -> Meeting:
    filename = f"{title.replace(' ', '-').lower()}.wav"
    (audio_dir / filename).write_bytes(b"RIFF....WAVEfake")
    meeting = Meeting(
        owner_id=owner.id,
        title=title,
        starts_at=datetime(2026, 12, 22, 10, 0),
        duration_minutes=30,
        status="processed",
        audio_filename=filename,
        audio_original_name=filename,
        audio_content_type="audio/wav",
        audio_size_bytes=16,
    )
    db.add(meeting)
    db.commit()
    db.refresh(meeting)
    return meeting


summary_calls: list[str] = []


def fake_summary(session, meeting_id: str):
    summary_calls.append(meeting_id)
    existing = session.query(Summary).filter_by(meeting_id=meeting_id).first()
    if existing is None:
        session.add(Summary(meeting_id=meeting_id, content="Fake AI summary", generated_by="fake:model"))
        session.commit()
    return None


fake_result = TranscriptionResult(
    segments=[
        TranscriptionSegment(start=0.0, end=3.2, text="Hello from real pipeline", speaker=None),
        TranscriptionSegment(start=3.5, end=6.0, text="Second turn", speaker=None),
    ],
    duration_seconds=6.2,
    language="English",
    provider="fake:model",
    diarized=False,
)
transcription_calls: list[str] = []


def fake_transcribe(path: Path) -> TranscriptionResult:
    transcription_calls.append(str(path.name))
    return fake_result


original_transcribe = transcription_service.transcribe_audio_file
original_summary = ai_service.generate_meeting_intelligence
transcription_service.transcribe_audio_file = fake_transcribe
ai_service.generate_meeting_intelligence = fake_summary

try:
    meeting = make_meeting("pipeline complete")
    processing_pipeline.enqueue_meeting_pipeline(db, meeting, auto_transcribe=True)
    db.refresh(meeting)
    check("enqueue persists uploaded stage", meeting.status == "processing" and meeting.transcription_status == "pending" and meeting.summary_status == "pending")
    check("first worker pass processes transcription", processing_pipeline.process_next_pending_job() is True)
    db.expire_all()
    meeting = db.get(Meeting, meeting.id)
    rows_db = db.query(TranscriptSegment).filter_by(meeting_id=meeting.id).order_by(TranscriptSegment.sequence).all()
    check("transcript rows saved with measured timing", len(rows_db) == 2 and rows_db[0].timestamps_estimated is False)
    check("timestamps and speaker persisted", rows_db[0].start_seconds == 0 and rows_db[0].end_seconds == 3 and rows_db[0].speaker_name == UNKNOWN_SPEAKER)
    check("transcription completed, summary pending", meeting.transcription_status == "completed" and meeting.summary_status == "pending" and meeting.transcription_provider == "fake:model")
    check("duration updated from transcription", meeting.audio_duration_seconds == 6.2 and meeting.duration_minutes == 1)
    check("second worker pass generates summary", processing_pipeline.process_next_pending_job() is True)
    db.expire_all()
    meeting = db.get(Meeting, meeting.id)
    check("pipeline finishes processed", meeting.status == "processed" and meeting.summary_status == "completed" and meeting.processing_completed_at is not None)
    check("completed summary exists", db.query(Summary).filter_by(meeting_id=meeting.id).count() == 1)

    # Re-running on the same meeting replaces segments instead of appending duplicates.
    fake_result = TranscriptionResult(
        segments=[TranscriptionSegment(start=0.0, end=2.0, text="Only new turn", speaker=None)],
        duration_seconds=2.0,
        language="English",
        provider="fake:model",
    )
    processing_pipeline.enqueue_meeting_pipeline(db, meeting, auto_transcribe=True)
    processing_pipeline.process_next_pending_job()
    processing_pipeline.process_next_pending_job()
    db.expire_all()
    meeting = db.get(Meeting, meeting.id)
    check("reprocessing does not duplicate transcript rows", db.query(TranscriptSegment).filter_by(meeting_id=meeting.id).count() == 1)
    check("reprocessing replaces old transcript text", db.query(TranscriptSegment).filter_by(meeting_id=meeting.id).one().text == "Only new turn")

    # Failure and retry path.
    fake_result = TranscriptionResult(
        segments=[
            TranscriptionSegment(start=0.0, end=3.2, text="Hello from real pipeline", speaker=None),
            TranscriptionSegment(start=3.5, end=6.0, text="Second turn", speaker=None),
        ],
        duration_seconds=6.2,
        language="English",
        provider="fake:model",
        diarized=False,
    )
    failed_meeting = make_meeting("pipeline failure")

    def fail_transcribe(_path: Path) -> TranscriptionResult:
        raise TranscriptionError("Synthetic transcription failure")

    transcription_service.transcribe_audio_file = fail_transcribe
    processing_pipeline.enqueue_meeting_pipeline(db, failed_meeting, auto_transcribe=True)
    processing_pipeline.process_next_pending_job()
    db.expire_all()
    failed_meeting = db.get(Meeting, failed_meeting.id)
    check("failed transcription marks meeting failed", failed_meeting.status == "failed" and failed_meeting.transcription_status == "failed")
    check("failure explains stage + error", failed_meeting.processing_error_stage == "transcription" and "Synthetic" in (failed_meeting.transcription_error or ""))
    check("failed transcription created no summary", db.query(Summary).filter_by(meeting_id=failed_meeting.id).count() == 0)
    check("failed transcription created no segments", db.query(TranscriptSegment).filter_by(meeting_id=failed_meeting.id).count() == 0)
    retried = processing_pipeline.retry_meeting_pipeline(db, failed_meeting.id)
    check("failed job retry requeues pending", retried.status == "processing" and retried.transcription_status == "pending")
    try:
        processing_pipeline.retry_meeting_pipeline(db, failed_meeting.id)
        check("duplicate retry is rejected", False)
    except processing_pipeline.PipelineConflictError:
        check("duplicate retry is rejected while in progress", True)
    transcription_service.transcribe_audio_file = fake_transcribe
    processing_pipeline.process_next_pending_job()
    processing_pipeline.process_next_pending_job()
    db.expire_all()
    failed_meeting = db.get(Meeting, failed_meeting.id)
    check("retry completes after provider recovers", failed_meeting.status == "processed" and failed_meeting.transcription_status == "completed")
    check("retry leaves exactly one transcript set", db.query(TranscriptSegment).filter_by(meeting_id=failed_meeting.id).count() == 2)

    # Summary failure keeps the transcript and retries only the summary.
    summary_meeting = make_meeting("summary failure")
    processing_pipeline.enqueue_meeting_pipeline(db, summary_meeting, auto_transcribe=True)
    processing_pipeline.process_next_pending_job()

    def failing_summary(_session, _meeting_id: str):
        raise AIGenerationError("Synthetic summary failure", 502)

    ai_service.generate_meeting_intelligence = failing_summary
    processing_pipeline.process_next_pending_job()
    db.expire_all()
    summary_meeting = db.get(Meeting, summary_meeting.id)
    check("summary failure keeps transcript", summary_meeting.transcription_status == "completed" and summary_meeting.summary_status == "failed")
    check("summary failure preserves transcript rows", db.query(TranscriptSegment).filter_by(meeting_id=summary_meeting.id).count() == 2)
    check("summary failure records summary error", summary_meeting.processing_error_stage == "summary" and "Synthetic" in (summary_meeting.summary_error or ""))
    calls_before = len(transcription_calls)
    ai_service.generate_meeting_intelligence = fake_summary
    processing_pipeline.retry_meeting_pipeline(db, summary_meeting.id)
    processing_pipeline.process_next_pending_job()
    db.expire_all()
    summary_meeting = db.get(Meeting, summary_meeting.id)
    check("summary retry completes without re-transcribing", summary_meeting.status == "processed" and len(transcription_calls) == calls_before)
    check("summary retry uses existing transcript", summary_meeting.summary_status == "completed" and db.query(TranscriptSegment).filter_by(meeting_id=summary_meeting.id).count() == 2)

    # Stale job guard: a changed audio filename cannot be overwritten.
    stale = make_meeting("stale audio")
    db.refresh(stale)
    stale.transcription_status = "processing"
    stale.audio_filename = "newer-file.wav"
    db.commit()
    saved_stale = processing_pipeline._save_transcription(stale.id, "older-file.wav", fake_result)
    check("stale transcription result is discarded", saved_stale is False and db.query(TranscriptSegment).filter_by(meeting_id=stale.id).count() == 0)

    # Opt-out clears pipeline state.
    opt_out = make_meeting("opt out")
    processing_pipeline.enqueue_meeting_pipeline(db, opt_out, auto_transcribe=False)
    db.refresh(opt_out)
    check("auto_transcribe=false keeps meeting processed", opt_out.status == "processed" and opt_out.transcription_status is None)
finally:
    transcription_service.transcribe_audio_file = original_transcribe
    ai_service.generate_meeting_intelligence = original_summary
    db.close()

print()
print(f"{passed} passed, {failed} failed")
engine.dispose()
_TMP.cleanup()
raise SystemExit(1 if failed else 0)
