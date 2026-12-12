"""Parsers for imported transcripts: plain text, WebVTT and Fireflies.ai Clone JSON.

Every parser returns the same `ParsedTranscript`. Text is never dropped: unlabelled
lines are attached to the previous speaker turn, and cues without text are reported
as warnings. When a source has no timestamps, segments get generated timings and
are flagged `estimated`, so they can always be told apart from measured times.
"""

import html
import json
import re
from dataclasses import dataclass, field
from math import ceil, floor
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, ValidationError, field_validator, model_validator

MAX_SEGMENTS = 5000
UNKNOWN_SPEAKER = "Unknown speaker"
WORDS_PER_MINUTE = 150
MIN_SEGMENT_SECONDS = 5

ImportFormat = Literal["auto", "txt", "vtt", "json"]
TimingMode = Literal["actual", "estimated", "mixed"]


class TranscriptFormatError(Exception):
    """The transcript could not be parsed; `message` says where and why."""

    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.message = message


@dataclass(frozen=True)
class ParsedSegment:
    speaker: str
    text: str
    start_seconds: int
    end_seconds: int
    estimated: bool
    line: int


@dataclass(frozen=True)
class ParsedTranscript:
    format: str
    segments: list[ParsedSegment]
    timing: TimingMode
    title: str | None = None
    warnings: list[str] = field(default_factory=list)

    @property
    def speakers(self) -> list[str]:
        seen: dict[str, None] = {}
        for segment in self.segments:
            seen.setdefault(segment.speaker, None)
        return list(seen)

    @property
    def duration_seconds(self) -> int:
        return max((segment.end_seconds for segment in self.segments), default=0)


# ---------------------------------------------------------------------------
# Shared helpers
# ---------------------------------------------------------------------------

_TIMESTAMP = r"(?:\d+:)?\d{1,2}:\d{2}(?:[.,]\d{1,3})?"
_TIMESTAMP_RE = re.compile(rf"^(?:{_TIMESTAMP})$")
_TXT_TIMESTAMP_PREFIX = re.compile(rf"^\[?({_TIMESTAMP})\]?\s+")
_SPEAKER_LABEL = re.compile(r"^([A-Za-z][A-Za-z .'\-]{0,59}?)\s*:\s+(\S.*)$")


def _to_seconds(stamp: str) -> float:
    """'01:02:03.250' or '02:03' â†’ seconds as a float."""

    if not _TIMESTAMP_RE.match(stamp):
        raise TranscriptFormatError(f"Invalid timestamp '{stamp}'.")
    clock, _, fraction = stamp.replace(",", ".").partition(".")
    parts = [int(part) for part in clock.split(":")]
    hours, minutes, seconds = ([0] * (3 - len(parts))) + parts if len(parts) == 2 else parts
    millis = int(fraction.ljust(3, "0")) if fraction else 0
    return hours * 3600 + minutes * 60 + seconds + millis / 1000


def _whole_seconds(start: float, end: float) -> tuple[int, int]:
    """Storage keeps whole seconds: start rounds down, end rounds up, and end stays after start."""

    start_s = floor(start)
    end_s = ceil(end)
    if end_s <= start_s:
        end_s = start_s + 1
    return start_s, end_s


def _estimate_bounds(texts: list[str], target_seconds: int | None) -> list[tuple[int, int]]:
    """Spread the meeting length across turns in proportion to their word counts."""

    words = [max(1, len(text.split())) for text in texts]
    total_words = sum(words)
    if target_seconds and target_seconds > 0:
        total_seconds = float(target_seconds)
    else:
        total_seconds = max(MIN_SEGMENT_SECONDS * len(texts), total_words / WORDS_PER_MINUTE * 60)

    bounds: list[tuple[int, int]] = []
    cursor = 0.0
    for count in words:
        start = round(cursor)
        cursor += total_seconds * count / total_words
        end = max(start + 1, round(cursor))
        bounds.append((start, end))
    return bounds


def _check_order(starts: list[float], lines: list[int]) -> None:
    for index in range(1, len(starts)):
        if starts[index] < starts[index - 1]:
            raise TranscriptFormatError(
                f"Line {lines[index]}: timestamp goes backwards (earlier than the previous turn). "
                "Timestamps must be in order."
            )


def _ensure_not_empty(texts: list[str]) -> None:
    if not texts:
        raise TranscriptFormatError("The transcript is empty. Add at least one line of dialogue.")
    if len(texts) > MAX_SEGMENTS:
        raise TranscriptFormatError(f"The transcript has more than {MAX_SEGMENTS} speaker turns.")


def _normalise_newlines(content: str) -> str:
    return content.replace("\r\n", "\n").replace("\r", "\n").lstrip("\ufeff")


# ---------------------------------------------------------------------------
# Plain text
# ---------------------------------------------------------------------------


def parse_txt(content: str, target_seconds: int | None = None) -> ParsedTranscript:
    """Lines like `Priya Nair: text`, optionally prefixed with `[00:01:02]`."""

    turns: list[dict[str, object]] = []
    for number, raw in enumerate(_normalise_newlines(content).split("\n"), start=1):
        line = raw.strip()
        if not line:
            continue

        start: float | None = None
        prefix = _TXT_TIMESTAMP_PREFIX.match(line)
        if prefix:
            start = _to_seconds(prefix.group(1))
            line = line[prefix.end():].strip()
            if not line:
                raise TranscriptFormatError(f"Line {number}: a timestamp must be followed by some text.")

        label = _SPEAKER_LABEL.match(line)
        if label:
            turns.append({"speaker": label.group(1).strip(), "parts": [label.group(2).strip()], "start": start, "line": number})
        elif turns and start is None:
            # Unlabelled continuation of the previous speaker: keep the text, never drop it.
            parts = turns[-1]["parts"]
            assert isinstance(parts, list)
            parts.append(line)
        else:
            turns.append({"speaker": UNKNOWN_SPEAKER, "parts": [line], "start": start, "line": number})

    texts = [" ".join(turn["parts"]) for turn in turns]  # type: ignore[arg-type]
    _ensure_not_empty(texts)

    timed = [turn["start"] is not None for turn in turns]
    if any(timed) and not all(timed):
        raise TranscriptFormatError(
            "Some speaker turns have timestamps and others do not. Add timestamps to every turn or to none."
        )

    warnings: list[str] = []
    unknown = sum(1 for turn in turns if turn["speaker"] == UNKNOWN_SPEAKER)
    if unknown:
        warnings.append(f"{unknown} turn(s) had no speaker label and were assigned to '{UNKNOWN_SPEAKER}'.")

    if all(timed):
        starts = [float(turn["start"]) for turn in turns]  # type: ignore[arg-type]
        lines = [int(turn["line"]) for turn in turns]  # type: ignore[arg-type]
        _check_order(starts, lines)
        ends = starts[1:] + [starts[-1] + max(MIN_SEGMENT_SECONDS, len(texts[-1].split()) / WORDS_PER_MINUTE * 60)]
        bounds = [_whole_seconds(s, e) for s, e in zip(starts, ends, strict=True)]
        # Starts are measured; only the final turn's end is estimated (no closing timestamp).
        estimated = [False] * len(turns)
        estimated[-1] = True
        timing: TimingMode = "actual"
        warnings.append("The last turn's end time is estimated because the file has no closing timestamp.")
    else:
        bounds = _estimate_bounds(texts, target_seconds)
        estimated = [True] * len(turns)
        timing = "estimated"
        warnings.append("No timestamps in the file: times were estimated from word counts and the meeting length.")

    segments = [
        ParsedSegment(
            speaker=str(turn["speaker"]),
            text=text,
            start_seconds=bounds[index][0],
            end_seconds=bounds[index][1],
            estimated=estimated[index],
            line=int(turn["line"]),  # type: ignore[arg-type]
        )
        for index, (turn, text) in enumerate(zip(turns, texts, strict=True))
    ]
    return ParsedTranscript(format="txt", segments=segments, timing=timing, warnings=warnings)


# ---------------------------------------------------------------------------
# WebVTT
# ---------------------------------------------------------------------------

_VTT_TIMING = re.compile(rf"^\s*({_TIMESTAMP})\s+-->\s+({_TIMESTAMP})")
_VTT_VOICE = re.compile(r"<v(?:\.[^\s>]+)?\s+([^>]+)>")
_VTT_TAG = re.compile(r"<[^>]+>")


def parse_vtt(content: str) -> ParsedTranscript:
    """WebVTT cues. Speaker comes from a `<v Name>` voice tag or a `Name: text` prefix."""

    text = _normalise_newlines(content)
    blocks = [block for block in re.split(r"\n\s*\n", text.strip()) if block.strip()]
    if not blocks or not blocks[0].lstrip().startswith("WEBVTT"):
        raise TranscriptFormatError("Not a WebVTT file: the first line must be 'WEBVTT'.")

    segments: list[ParsedSegment] = []
    starts: list[float] = []
    lines_for_errors: list[int] = []
    warnings: list[str] = []
    cue_number = 0

    for block in blocks[1:]:
        block_lines = block.split("\n")
        first = block_lines[0].strip()
        timing_index = next((i for i, line in enumerate(block_lines) if "-->" in line), None)
        if timing_index is None:
            if first.startswith(("NOTE", "STYLE", "REGION")):
                continue
            cue_number += 1
            raise TranscriptFormatError(f"Cue {cue_number}: no timing line ('00:00:01.000 --> 00:00:04.000').")

        cue_number += 1
        match = _VTT_TIMING.match(block_lines[timing_index])
        if not match:
            raise TranscriptFormatError(
                f"Cue {cue_number}: malformed timing line '{block_lines[timing_index].strip()}'."
            )
        start, end = _to_seconds(match.group(1)), _to_seconds(match.group(2))
        if end <= start:
            raise TranscriptFormatError(f"Cue {cue_number}: the cue ends before it starts.")

        body = " ".join(line.strip() for line in block_lines[timing_index + 1 :] if line.strip())
        if not body:
            warnings.append(f"Cue {cue_number} has no text and was skipped.")
            continue

        voice = _VTT_VOICE.search(body)
        speaker = voice.group(1).strip() if voice else None
        cleaned = html.unescape(_VTT_TAG.sub("", body)).strip()
        if speaker is None:
            label = _SPEAKER_LABEL.match(cleaned)
            if label:
                speaker, cleaned = label.group(1).strip(), label.group(2).strip()
        if not cleaned:
            warnings.append(f"Cue {cue_number} has a speaker tag but no text and was skipped.")
            continue

        whole_start, whole_end = _whole_seconds(start, end)
        starts.append(start)
        lines_for_errors.append(cue_number)
        segments.append(
            ParsedSegment(
                speaker=speaker or UNKNOWN_SPEAKER,
                text=cleaned,
                start_seconds=whole_start,
                end_seconds=whole_end,
                estimated=False,
                line=cue_number,
            )
        )

    _ensure_not_empty([segment.text for segment in segments])
    _check_order(starts, lines_for_errors)
    unknown = sum(1 for segment in segments if segment.speaker == UNKNOWN_SPEAKER)
    if unknown:
        warnings.append(f"{unknown} cue(s) had no speaker and were assigned to '{UNKNOWN_SPEAKER}'.")
    return ParsedTranscript(format="vtt", segments=segments, timing="actual", warnings=warnings)


# ---------------------------------------------------------------------------
# JSON
# ---------------------------------------------------------------------------


class JsonSegmentIn(BaseModel):
    """One turn in the JSON import format. `start` and `end` are optional, but only together."""

    model_config = ConfigDict(extra="ignore")

    speaker: str = Field(min_length=1, max_length=120)
    text: str = Field(min_length=1, max_length=5000)
    start: float | None = Field(default=None, ge=0)
    end: float | None = Field(default=None, ge=0)

    @field_validator("speaker", "text")
    @classmethod
    def not_blank(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("must not be blank")
        return cleaned

    @model_validator(mode="after")
    def timing_pair(self) -> "JsonSegmentIn":
        if (self.start is None) != (self.end is None):
            raise ValueError("start and end must be provided together")
        if self.start is not None and self.end is not None and self.end <= self.start:
            raise ValueError("end must be greater than start")
        return self


class JsonTranscriptIn(BaseModel):
    """Accepted JSON shape: `{"title": "...", "segments": [...]}` or a bare list of segments."""

    model_config = ConfigDict(extra="ignore")

    title: str | None = Field(default=None, max_length=255)
    segments: list[JsonSegmentIn] = Field(min_length=1, max_length=MAX_SEGMENTS)


def _first_validation_error(error: ValidationError) -> str:
    first = error.errors()[0]
    location = ".".join(str(part) for part in first["loc"]) or "document"
    return f"Invalid transcript JSON at '{location}': {first['msg']}"


def parse_json(content: str, target_seconds: int | None = None) -> ParsedTranscript:
    try:
        payload = json.loads(_normalise_newlines(content))
    except json.JSONDecodeError as exc:
        raise TranscriptFormatError(f"Malformed JSON: {exc.msg} (line {exc.lineno}, column {exc.colno}).") from exc

    if isinstance(payload, list):
        payload = {"segments": payload}
    if not isinstance(payload, dict):
        raise TranscriptFormatError("Transcript JSON must be an object with a 'segments' list, or a list of segments.")

    try:
        document = JsonTranscriptIn.model_validate(payload)
    except ValidationError as exc:
        raise TranscriptFormatError(_first_validation_error(exc)) from exc

    texts = [item.text for item in document.segments]
    timed = [item.start is not None for item in document.segments]
    if any(timed) and not all(timed):
        raise TranscriptFormatError(
            "Some segments have start/end times and others do not. Provide times for every segment or for none."
        )

    if all(timed):
        starts = [float(item.start) for item in document.segments if item.start is not None]
        ends = [float(item.end) for item in document.segments if item.end is not None]
        _check_order(starts, list(range(1, len(starts) + 1)))
        bounds = [_whole_seconds(s, e) for s, e in zip(starts, ends, strict=True)]
        timing: TimingMode = "actual"
        estimated = False
    else:
        bounds = _estimate_bounds(texts, target_seconds)
        timing = "estimated"
        estimated = True

    segments = [
        ParsedSegment(
            speaker=item.speaker,
            text=item.text,
            start_seconds=bounds[index][0],
            end_seconds=bounds[index][1],
            estimated=estimated,
            line=index + 1,
        )
        for index, item in enumerate(document.segments)
    ]
    warnings = [] if timing == "actual" else [
        "No timestamps in the JSON: times were estimated from word counts and the meeting length."
    ]
    return ParsedTranscript(format="json", segments=segments, timing=timing, title=document.title, warnings=warnings)


# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------


def detect_format(content: str) -> Literal["txt", "vtt", "json"]:
    stripped = content.lstrip("\ufeff").lstrip()
    if stripped.startswith("WEBVTT"):
        return "vtt"
    if stripped[:1] in ("{", "["):
        return "json"
    return "txt"


def parse_transcript(content: str, fmt: ImportFormat = "auto", target_seconds: int | None = None) -> ParsedTranscript:
    if not content.strip():
        raise TranscriptFormatError("The transcript is empty. Add at least one line of dialogue.")
    chosen = detect_format(content) if fmt == "auto" else fmt
    if chosen == "vtt":
        return parse_vtt(content)
    if chosen == "json":
        return parse_json(content, target_seconds)
    return parse_txt(content, target_seconds)
