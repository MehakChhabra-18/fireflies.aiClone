"""Real speech-to-text provider adapter for uploaded recordings.

Default provider: Groq Whisper (`whisper-large-v3-turbo`) through its
OpenAI-compatible ``POST /audio/transcriptions`` endpoint. Any compatible
endpoint can be configured with ``TRANSCRIPTION_*`` settings.

Groq Whisper returns measured segment timestamps but does **not** perform
speaker diarization. Segments therefore carry an honest ``Unknown speaker``
label. If a configured provider returns ``speaker`` / ``speaker_label`` on its
segments, those labels are normalized to ``Speaker 1``, ``Speaker 2``, ...
based on first appearance. No participant identity is ever guessed.

Large files are converted to mono 16 kHz FLAC with the bundled ffmpeg binary.
Files that are still above the provider upload limit are split into timed
chunks and transcribed sequentially with timestamp offsets applied.
"""

from __future__ import annotations

import logging
import math
import re
import subprocess
import tempfile
import time
import wave
from dataclasses import dataclass, field
from pathlib import Path

import requests

from app.core.config import settings

logger = logging.getLogger(__name__)

DEFAULT_PROVIDER = "groq"
DEFAULT_MODEL = "whisper-large-v3-turbo"
GROQ_DEFAULT_BASE_URL = "https://api.groq.com/openai/v1"
UNKNOWN_SPEAKER = "Unknown speaker"

# Formats accepted directly by Groq Whisper (and most compatible endpoints).
_DIRECT_FORMATS = {".flac", ".mp3", ".mp4", ".mpeg", ".mpga", ".m4a", ".ogg", ".wav", ".webm"}
_CONTENT_TYPES = {
    ".flac": "audio/flac",
    ".mp3": "audio/mpeg",
    ".mp4": "audio/mp4",
    ".mpeg": "audio/mpeg",
    ".mpga": "audio/mpeg",
    ".m4a": "audio/mp4",
    ".ogg": "audio/ogg",
    ".wav": "audio/wav",
    ".webm": "audio/webm",
}
_DURATION_RE = re.compile(r"Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)")
_SAFE_KEY_NAMES = "TRANSCRIPTION_API_KEY (or GROQ_API_KEY for the default Groq provider)"


class TranscriptionError(Exception):
    """A user-safe transcription failure; details are logged server-side."""

    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.message = message


@dataclass
class TranscriptionSegment:
    start: float
    end: float
    text: str
    speaker: str | None = None


@dataclass
class TranscriptionResult:
    segments: list[TranscriptionSegment] = field(default_factory=list)
    duration_seconds: float | None = None
    language: str | None = None
    provider: str = ""
    diarized: bool = False


@dataclass
class _ProviderConfig:
    name: str
    model: str
    base_url: str
    api_key: str


@dataclass
class _PreparedChunk:
    path: Path
    offset_seconds: float
    content_type: str


def provider_name() -> str:
    return (settings.transcription_provider or DEFAULT_PROVIDER).strip().lower()


def provider_model() -> str:
    return (settings.transcription_model or DEFAULT_MODEL).strip()


def provider_base_url() -> str:
    configured = (settings.transcription_base_url or "").strip().rstrip("/")
    if configured:
        return configured
    if provider_name() == DEFAULT_PROVIDER:
        return (
            (settings.groq_base_url or GROQ_DEFAULT_BASE_URL).strip().rstrip("/")
        )
    return ""


def provider_api_key() -> str:
    explicit = (settings.transcription_api_key or "").strip()
    if explicit:
        return explicit
    if provider_name() == DEFAULT_PROVIDER:
        return (settings.groq_api_key or "").strip()
    return ""


def provider_label() -> str:
    return f"{provider_name()}:{provider_model()}"


def is_configured() -> bool:
    return bool(provider_base_url() and provider_api_key())


def provider_diarization_mode() -> str:
    """Groq Whisper does not diarize; other compatible providers may return labels."""

    return "unsupported" if provider_name() == DEFAULT_PROVIDER else "provider-dependent"


def _config() -> _ProviderConfig:
    base_url = provider_base_url()
    api_key = provider_api_key()
    if not base_url:
        raise TranscriptionError(
            "The transcription provider URL is not configured. Set "
            "TRANSCRIPTION_BASE_URL (or GROQ_BASE_URL for Groq)."
        )
    if not api_key:
        raise TranscriptionError(
            "The transcription API key is not configured. Set "
            f"{_SAFE_KEY_NAMES} in backend/.env and restart the server."
        )
    return _ProviderConfig(
        name=provider_name(),
        model=provider_model(),
        base_url=base_url,
        api_key=api_key,
    )


def _ffmpeg_exe() -> str | None:
    try:
        import imageio_ffmpeg

        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:  # noqa: BLE001 - optional binary lookup
        return None


def _probe_duration_seconds(path: Path) -> float | None:
    """Best-effort duration without decoding the whole recording."""

    if path.suffix.lower() == ".wav":
        try:
            with wave.open(str(path), "rb") as handle:
                rate = handle.getframerate()
                frames = handle.getnframes()
                if rate > 0 and frames > 0:
                    return frames / float(rate)
        except (wave.Error, OSError):
            pass

    exe = _ffmpeg_exe()
    if not exe:
        return None
    try:
        proc = subprocess.run(
            [exe, "-hide_banner", "-i", str(path)],
            capture_output=True,
            text=True,
            timeout=30,
        )
    except (OSError, subprocess.SubprocessError):
        return None
    match = _DURATION_RE.search(proc.stderr or "")
    if not match:
        return None
    hours, minutes, seconds = match.groups()
    return int(hours) * 3600 + int(minutes) * 60 + float(seconds)


def _run_ffmpeg(args: list[str], *, purpose: str) -> None:
    exe = _ffmpeg_exe()
    if not exe:
        raise TranscriptionError(
            "ffmpeg is not available to prepare this recording for transcription."
        )
    try:
        proc = subprocess.run(
            [exe, "-y", "-hide_banner", "-loglevel", "error", *args],
            capture_output=True,
            text=True,
            timeout=600,
        )
    except subprocess.TimeoutExpired as exc:
        raise TranscriptionError(
            f"Audio {purpose} timed out. Try a shorter recording."
        ) from exc
    except OSError as exc:
        raise TranscriptionError(
            f"Audio {purpose} could not run because ffmpeg failed to start."
        ) from exc
    if proc.returncode != 0:
        logger.warning(
            "ffmpeg %s failed (rc=%s): %s",
            purpose,
            proc.returncode,
            (proc.stderr or "")[-500:],
        )
        raise TranscriptionError(
            f"The recording could not be prepared for transcription ({purpose} failed). "
            "Check that it is a valid audio file."
        )


def _prepare_chunks(path: Path, workdir: Path) -> list[_PreparedChunk]:
    """Return one or more provider-uploadable files with time offsets."""

    max_bytes = max(1, settings.transcription_max_upload_mb) * 1024 * 1024
    suffix = path.suffix.lower()
    size = path.stat().st_size

    if suffix in _DIRECT_FORMATS and size <= max_bytes:
        return [
            _PreparedChunk(
                path=path,
                offset_seconds=0.0,
                content_type=_CONTENT_TYPES.get(suffix, "application/octet-stream"),
            )
        ]

    converted = workdir / "converted.flac"
    _run_ffmpeg(
        [
            "-i",
            str(path),
            "-vn",
            "-ac",
            "1",
            "-ar",
            "16000",
            "-c:a",
            "flac",
            str(converted),
        ],
        purpose="conversion",
    )
    if not converted.exists() or converted.stat().st_size == 0:
        raise TranscriptionError(
            "The recording could not be prepared for transcription (no audio stream found)."
        )

    if converted.stat().st_size <= max_bytes:
        return [
            _PreparedChunk(
                path=converted,
                offset_seconds=0.0,
                content_type="audio/flac",
            )
        ]

    # Too large even after FLAC compression: split into timed chunks.
    chunk_seconds = max(30, int(settings.transcription_chunk_seconds))
    pattern = workdir / "chunk_%03d.flac"
    _run_ffmpeg(
        [
            "-i",
            str(path),
            "-vn",
            "-ac",
            "1",
            "-ar",
            "16000",
            "-c:a",
            "flac",
            "-f",
            "segment",
            "-segment_time",
            str(chunk_seconds),
            "-reset_timestamps",
            "1",
            str(pattern),
        ],
        purpose="chunking",
    )
    chunk_files = sorted(workdir.glob("chunk_*.flac"))
    if not chunk_files:
        raise TranscriptionError(
            "The recording could not be divided into transcribable chunks."
        )
    max_chunks = max(
        1, math.ceil(max(1, settings.transcription_max_minutes) * 60 / chunk_seconds) + 2
    )
    if len(chunk_files) > max_chunks:
        raise TranscriptionError(
            "The recording is too long to transcribe within the configured limit."
        )

    chunks: list[_PreparedChunk] = []
    offset = 0.0
    for chunk in chunk_files:
        if chunk.stat().st_size > max_bytes:
            raise TranscriptionError(
                "An audio chunk is still larger than the transcription provider limit. "
                "Increase TRANSCRIPTION_CHUNK_SECONDS or lower TRANSCRIPTION_MAX_UPLOAD_MB."
            )
        chunks.append(
            _PreparedChunk(
                path=chunk,
                offset_seconds=offset,
                content_type="audio/flac",
            )
        )
        duration = _probe_duration_seconds(chunk)
        if duration is not None:
            offset += duration
        else:
            offset += float(chunk_seconds)
    return chunks


def _normalise_speaker(raw: object) -> str | None:
    if raw is None:
        return None
    value = str(raw).strip()
    return value or None


def _parse_provider_payload(
    payload: dict[str, object], *, provider: str, offset: float
) -> tuple[list[TranscriptionSegment], float | None, str | None, bool]:
    raw_segments = payload.get("segments")
    segments: list[TranscriptionSegment] = []
    diarized = False

    # Provider labels (if any) are mapped to "Speaker N" by first appearance.
    speaker_map: dict[str, str] = {}

    def speaker_label(raw_speaker: object) -> str | None:
        nonlocal diarized
        value = _normalise_speaker(raw_speaker)
        if value is None:
            return None
        diarized = True
        if value not in speaker_map:
            speaker_map[value] = f"Speaker {len(speaker_map) + 1}"
        return speaker_map[value]

    if isinstance(raw_segments, list):
        for item in raw_segments:
            if not isinstance(item, dict):
                continue
            text = " ".join(str(item.get("text") or "").split())
            if not text:
                continue
            try:
                start = max(0.0, float(item.get("start", 0.0))) + offset
                end = max(start, float(item.get("end", item.get("start", 0.0))) + offset)
            except (TypeError, ValueError):
                continue
            speaker_raw = (
                item.get("speaker")
                if item.get("speaker") is not None
                else item.get("speaker_label")
            )
            segments.append(
                TranscriptionSegment(
                    start=start,
                    end=end,
                    text=text,
                    speaker=speaker_label(speaker_raw),
                )
            )

    if not segments:
        text = " ".join(str(payload.get("text") or "").split())
        if text:
            try:
                duration = float(payload.get("duration") or 0.0)
            except (TypeError, ValueError):
                duration = 0.0
            end = offset + max(duration, 1.0)
            segments.append(
                TranscriptionSegment(start=offset, end=end, text=text, speaker=None)
            )

    duration_raw = payload.get("duration")
    try:
        duration = float(duration_raw) if duration_raw is not None else None
    except (TypeError, ValueError):
        duration = None
    if duration is not None and duration <= 0:
        duration = None

    language_raw = payload.get("language")
    language = str(language_raw).strip()[:20] if language_raw else None
    return segments, duration, language, diarized


def _error_for_status(status: int, body: str, *, provider: str) -> TranscriptionError:
    snippet = body[:300].replace("\n", " ")
    logger.warning("Transcription provider %s returned HTTP %s: %s", provider, status, snippet)
    if status in (401, 403):
        return TranscriptionError(
            "The transcription provider rejected the API key. Check "
            f"{_SAFE_KEY_NAMES} and restart the server."
        )
    if status == 413:
        return TranscriptionError(
            "The recording is larger than the transcription provider accepts. "
            "Try a shorter recording or a lower bitrate."
        )
    if status == 429:
        return TranscriptionError(
            "The transcription provider rate limit was reached. Wait a moment and retry."
        )
    if status == 400:
        return TranscriptionError(
            "The transcription provider rejected the recording. Check that it is a valid "
            "audio file and that TRANSCRIPTION_MODEL is available."
        )
    if status >= 500:
        return TranscriptionError(
            "The transcription provider is temporarily unavailable. Please retry."
        )
    return TranscriptionError(
        f"Transcription provider request failed (HTTP {status}). Please retry."
    )


def _request_chunk(
    config: _ProviderConfig, chunk: _PreparedChunk, timeout: int
) -> dict[str, object]:
    url = f"{config.base_url}/audio/transcriptions"
    headers = {"Authorization": f"Bearer {config.api_key}"}
    data: dict[str, str] = {
        "model": config.model,
        "response_format": "verbose_json",
        "timestamp_granularities[]": "segment",
        "temperature": "0",
    }
    language = (settings.transcription_language or "").strip()
    if language:
        data["language"] = language
    prompt = (settings.transcription_prompt or "").strip()
    if prompt:
        data["prompt"] = prompt[:224]

    last_error: TranscriptionError | None = None
    for attempt in (1, 2):
        try:
            with chunk.path.open("rb") as handle:
                response = requests.post(
                    url,
                    headers=headers,
                    data=data,
                    files={
                        "file": (
                            chunk.path.name,
                            handle,
                            chunk.content_type,
                        )
                    },
                    timeout=(10, timeout),
                )
        except requests.Timeout as exc:
            last_error = TranscriptionError(
                "The transcription provider timed out. Please retry."
            )
            logger.warning(
                "Transcription provider %s timed out (attempt=%d, model=%s)",
                config.name,
                attempt,
                config.model,
            )
            if attempt == 1:
                time.sleep(2)
                continue
            raise last_error from exc
        except requests.RequestException as exc:
            last_error = TranscriptionError(
                "The transcription provider could not be reached. Check the network and retry."
            )
            logger.warning(
                "Transcription provider %s network error (attempt=%d): %s",
                config.name,
                attempt,
                type(exc).__name__,
            )
            if attempt == 1:
                time.sleep(2)
                continue
            raise last_error from exc

        status = response.status_code
        if status == 429 or status >= 500:
            last_error = _error_for_status(status, response.text or "", provider=config.name)
            if attempt == 1:
                time.sleep(2)
                continue
            raise last_error
        if status >= 400:
            raise _error_for_status(status, response.text or "", provider=config.name)

        try:
            payload = response.json()
        except ValueError as exc:
            logger.warning(
                "Transcription provider %s returned non-JSON body", config.name
            )
            raise TranscriptionError(
                "The transcription provider returned an unreadable response. Please retry."
            ) from exc
        if not isinstance(payload, dict):
            raise TranscriptionError(
                "The transcription provider returned an unexpected response. Please retry."
            )
        return payload

    # Unreachable, but keeps type checkers satisfied.
    raise last_error or TranscriptionError("Transcription provider request failed.")


def transcribe_audio_file(audio_path: Path) -> TranscriptionResult:
    """Transcribe one stored recording using the configured provider."""

    config = _config()
    path = Path(audio_path)
    if not path.is_file():
        raise TranscriptionError("The recording file is missing on disk.")
    if path.stat().st_size == 0:
        raise TranscriptionError("The recording file is empty.")

    duration = _probe_duration_seconds(path)
    max_minutes = max(1, int(settings.transcription_max_minutes))
    if duration is not None:
        if duration < 0.1:
            raise TranscriptionError("The recording is too short to transcribe.")
        if duration > max_minutes * 60:
            raise TranscriptionError(
                f"The recording is longer than the {max_minutes}-minute transcription limit."
            )

    timeout = max(10, int(settings.transcription_timeout_seconds))
    all_segments: list[TranscriptionSegment] = []
    total_duration = 0.0
    detected_language: str | None = None
    diarized = False

    with tempfile.TemporaryDirectory(prefix="meetly-asr-") as temp_dir:
        chunks = _prepare_chunks(path, Path(temp_dir))
        for index, chunk in enumerate(chunks, start=1):
            payload = _request_chunk(config, chunk, timeout)
            segments, chunk_duration, language, chunk_diarized = _parse_provider_payload(
                payload, provider=config.name, offset=chunk.offset_seconds
            )
            all_segments.extend(segments)
            diarized = diarized or chunk_diarized
            if language and not detected_language:
                detected_language = language
            if chunk_duration is not None:
                total_duration += chunk_duration
            elif chunk.offset_seconds == 0 and len(chunks) == 1 and duration is not None:
                total_duration = duration
            logger.info(
                "Transcribed chunk %d/%d (%s, %.1fs, %d segments)",
                index,
                len(chunks),
                config.name,
                chunk_duration or 0.0,
                len(segments),
            )

        if not total_duration and duration is not None:
            total_duration = duration

        # If the provider narrowed only a single chunk and reported duration,
        # use the probed duration as a fallback/consistency value.
        if len(chunks) == 1 and duration is not None:
            total_duration = max(total_duration, duration) if total_duration else duration

        all_segments.sort(key=lambda item: (item.start, item.end))
        if not all_segments:
            raise TranscriptionError(
                "No speech was detected in the recording, so no transcript was created."
            )

        return TranscriptionResult(
            segments=all_segments,
            duration_seconds=round(total_duration, 3) if total_duration > 0 else None,
            language=detected_language,
            provider=f"{config.name}:{config.model}",
            diarized=diarized,
        )


def provider_status() -> dict[str, object]:
    """Safe provider metadata for the status endpoint (never includes the key)."""

    return {
        "provider": provider_name(),
        "model": provider_model(),
        "configured": is_configured(),
        "baseUrlConfigured": bool(provider_base_url()),
        "apiKeyConfigured": bool(provider_api_key()),
        "diarization": provider_diarization_mode(),
        "diarizationNote": (
            "The default Groq Whisper provider returns no speaker labels; "
            "segments are labelled 'Unknown speaker'."
            if provider_name() == DEFAULT_PROVIDER
            else "Speaker labels are used when the provider returns them; "
            "otherwise segments are labelled 'Unknown speaker'."
        ),
        "maxUploadMb": settings.transcription_max_upload_mb,
        "maxMinutes": settings.transcription_max_minutes,
    }
