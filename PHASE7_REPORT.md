# Phase 7 Report — Real AMI Meeting Corpus Demo Library

Date: 12 December 2026  
Project: Fireflies.ai Clone (`firefliesClone`)  
Scope: two real, licensed AMI audio excerpts with matching automatic transcripts

---

## 1. Summary

Phase 7 replaces the “no genuine recordings” limitation with **two real, timestamped meeting
excerpts** from the AMI Meeting Corpus:

| Demo | Source meeting | Excerpt | Duration | Speakers |
| --- | --- | --- | --- | --- |
| Single-speaker | `IN1014` | 1050.22–1112.23 s | 62.01 s | `SPEAKER_00` |
| Two-speaker | `EN2009d` | 4941.96–4965.24 s | 23.28 s | `SPEAKER_00`, `SPEAKER_01` |

They are imported by a repeatable script, stored through the existing audio-upload/storage layer,
and played by the existing real HTML audio player. The eight synthetic seed meetings are untouched.

The current database state after import is:

```text
users=1
meetings=10                  # 8 synthetic + 2 real AMI demos
transcript_segments=202      # 192 synthetic + 10 AMI
transcript_annotations=0
summaries=8                  # synthetic only; demos have no generated summary
action_items=36              # synthetic only; demos have no invented tasks
participants=15              # 12 synthetic + 3 AMI speaker labels
topics=29
meeting_topics=32
```

No database schema migration was required. One new multipart endpoint (`POST /api/meetings/upload`)
was added for the combined recording + optional transcript flow.

### Gap audit and closure

| Area | Audit result | Action |
| --- | --- | --- |
| MP3/WAV upload | Already implemented with extension/magic-byte/size validation | Reused; added combined route |
| Audio storage | Already on disk with DB metadata and safe generated names | Reused; added format field to API/UI |
| Recording information | Name/status existed; format and size were not displayed | Added name, format, size and Ready/Loading/Error strip |
| Combined upload | Audio could only be attached after a meeting existed | Added recording + optional transcript import modal/endpoint |
| Timestamped transcript | Already implemented | Reused |
| Search/highlight/navigation | Already implemented | Reused |
| Click-to-seek/active segment | Already implemented with real HTML audio events | Reused |
| Auto-scroll | Already implemented with a manual-scroll-friendly follow | Reused |
| TXT/VTT/JSON validation | Already implemented | Reused; combined flow returns useful 422s |
| Real demos | Two genuine AMI excerpts already imported | Verified and retained; automatic transcripts documented |
| Simulated playback | Not used for recordings | Real `<audio>` events only; preview clock only for synthetic meetings without audio |

---

## 2. Source, license and attribution

- **Corpus:** AMI Meeting Corpus
- **Credit:** AMI Consortium / University of Edinburgh
- **License:** Creative Commons Attribution 4.0 International (CC BY 4.0)
- **Source signal:** `Mix-Headset` WAV
- **Original URLs:**
  - `https://groups.inf.ed.ac.uk/ami/AMICorpusMirror/amicorpus/HeadsetAudio/IN1014.Mix-Headset.wav`
  - `https://groups.inf.ed.ac.uk/ami/AMICorpusMirror/amicorpus/HeadsetAudio/EN2009d.Mix-Headset.wav`

The application is not affiliated with or endorsed by the AMI Consortium or the University of
Edinburgh.

Attribution is shown in:

- `README.md`
- `FINAL_COMPLETION_REPORT.md`
- `backend/demo_assets/ami/ATTRIBUTION.md`
- The meeting detail page, via an **AMI demo · CC BY 4.0 · automatic transcript** badge
- The meeting description, which includes source meeting, crop range, transcript source and
  automatic-transcription limitation, license and no-endorsement note; full URLs live in
  `backend/demo_assets/ami/ATTRIBUTION.md`.

No API keys, private recordings or copyrighted third-party material were committed.

---

## 3. Audio acquisition and crop verification

The Edinburgh mirror returned intermittent `503 Service Unavailable` responses for `HEAD` and
initial range requests. Retrying the requests succeeded. The source WAVs were downloaded and their
headers/durations verified:

| Source | Bytes | Channels | Rate | Sample width | Duration |
| --- | --- | --- | --- | --- | --- |
| `IN1014.Mix-Headset.wav` | 118,171,864 | 1 | 16 kHz | 16-bit | 3692.869 s |
| `EN2009d.Mix-Headset.wav` | 170,379,992 | 1 | 16 kHz | 16-bit | 5324.373 s |

Excerpts were produced with FFmpeg, preserving 16 kHz mono 16-bit PCM audio:

```powershell
ffmpeg -y -i IN1014.Mix-Headset.wav -ss 1050.22 -t 62.01 -c:a pcm_s16le IN1014_1050.22-1112.23.wav
ffmpeg -y -i EN2009d.Mix-Headset.wav -ss 4941.96 -t 23.28 -c:a pcm_s16le EN2009d_4941.96-4965.24.wav
```

Verified output:

| Excerpt | Frames | Duration | Bytes |
| --- | --- | --- | --- |
| `IN1014_1050.22-1112.23.wav` | 992,160 | 62.010 s | 1,984,398 |
| `EN2009d_4941.96-4965.24.wav` | 372,480 | 23.280 s | 745,038 |

A manual sample-level check confirmed the first and last 100 PCM frames of each crop match the
original source at the specified offsets. The full originals were not committed; only the small
excerpts and their provider JSON files are in `backend/demo_assets/ami/`.

---

## 4. Transcript provenance and handling

Transcript data came from the supplied WhisperX sample files:

- `IN1014`: <https://whisperx.app/samples/whisperx/human-solo/provider.json>
- `EN2009d`: <https://whisperx.app/samples/whisperx/human-conversation/provider.json>

**These are automatic speech recognition output, not manually verified transcripts.** They may
contain recognition errors; they are documented as such in the UI and README.

What was preserved:

- Supplied words and punctuation (after trimming surrounding whitespace only)
- Speaker labels exactly as supplied (`SPEAKER_00`, `SPEAKER_01`)
- Segment ordering
- Timestamps converted to the existing whole-second schema

What was changed and why:

- Sub-second timestamps are floored at the start and ceiled at the end because
  `transcript_segments.start_seconds` / `end_seconds` are integers. This is the existing schema; no
  migration was added.
- `EN2009d_provider.json` contains 25 segments up to 96.1 s, but the requested crop ends at 23.28 s.
  Only the **first five segments that begin inside the crop** are imported; later segments belong to
  audio outside the excerpt and are not shown as part of it.
- `IN1014_provider.json` has 5 segments up to 61.389 s; all 5 fit inside the 62.01 s crop.

No dialogue, participants, decisions, summaries or action items were invented. The demo meetings
have no summary and zero action items.

---

## 5. Integration with the existing architecture

### Reused

- `audio_service.store_audio` / safe filenames / content sniffing / metadata fields
- `GET /api/meetings/{id}/audio` with HTTP range support
- Existing `Meeting`, `Participant`, `TranscriptSegment` models
- Existing transcript detail UI, player, seeking and active-turn synchronization
- Existing meeting detail/list APIs

### Added

- `audio_service.attach_audio_file()` — a synchronous local-file variant of the upload path for the
  importer. It reuses the same extension, magic-byte, size and safe-path checks, copies (never
  moves) the source, and reuses the same metadata commit logic.
- `POST /api/meetings/upload` — creates a meeting from an MP3/WAV recording with an optional
  TXT/VTT/JSON transcript in one multipart request. If attaching the audio fails, the newly created
  meeting is removed.
- The import modal now has an optional recording picker; audio-only imports are supported, and the
  transcript can be pasted or uploaded alongside the audio.
- The player exposes the recording name, format, file size and Ready/Loading/Playback error status.
- `scripts/import_ami_demos.py` — idempotent demo importer.
- `scripts/ami_demo_check.py` — asset/API/idempotency verification (67 checks).
- `backend/demo_assets/ami/` — two excerpts, two provider JSON files and `ATTRIBUTION.md`.
- AMI attribution badge on the meeting detail header.

### Idempotency

Each demo has a deterministic UUID5 meeting ID derived from a namespace and its source/crop key.
The importer:

1. Creates the meeting if absent, otherwise updates only that demo-owned meeting.
2. Creates or reuses deterministic speaker-label participant emails.
3. Compares the desired transcript rows with the existing rows. Re-running the same data is a no-op;
   a changed source replaces the demo transcript within that meeting only.
4. Reuses an existing playable audio file and **never replaces** it; only attaches the asset when
   the meeting has no playable recording (so a user upload is preserved).
5. Never deletes or modifies the synthetic seed meetings or user-uploaded audio.

Second run output:

```text
in1014-1050.22-1112.23: existing, 5 segments, 62.01s, speakers=SPEAKER_00,
  audio=kept, transcript=kept
en2009d-4941.96-4965.24: existing, 5 segments, 23.28s, speakers=SPEAKER_00, SPEAKER_01,
  audio=kept, transcript=kept
```

---

## 6. Playback and synchronization verification

Browser verification against the production build:

- `IN1014` audio duration: **62.01 s**
- `EN2009d` audio duration: **23.28 s**
- Play/pause worked; the ended state was reached on B at 23.28 s.
- Clicking `0:24` in IN1014 set `audio.currentTime = 24.00`.
- Clicking `0:15` in EN2009d set `audio.currentTime = 15.00`.
- Clicking `0:34` then `0:08` in IN1014 moved the playhead backwards/forwards correctly
  (`34.00` → `8.00`).
- Setting speed to 1.5× produced `audio.playbackRate = 1.5`.
- Active transcript highlighting followed playback: IN1014 moved to the `0:34` turn while playing;
  EN2009d moved to the `0:16` turn.
- Both demos stream from `/api/meetings/{id}/audio`; there is no simulated playback for them.
- The AMI attribution badge and automatic-transcript note are visible on the detail page.
- The only console error was the expected `404` from requesting a summary for a demo meeting that
  intentionally has none; the UI handles it as an empty summary state.

The synthetic seed meetings still use the labelled preview clock because they have no audio.

---

## 7. Tests executed

Run sequentially against the live backend on port 8000.

| Command | Result |
| --- | --- |
| `scripts\import_ami_demos.py` (first run) | created both demo meetings, 5 + 5 segments, attached both WAVs |
| `scripts\import_ami_demos.py` (second run) | no duplicates: `created=False`, `transcript_changed=False`, `audio_changed=False` |
| `scripts\ami_demo_check.py` | **67 passed, 0 failed** |
| `scripts\recording_upload_check.py` | **22 passed, 0 failed** |
| `scripts\smoke_test.py` | **60 passed, 0 failed** |
| `scripts\phase3_smoke_test.py` | **24 passed, 0 failed** |
| `scripts\phase4_import_check.py` | **48 passed, 0 failed** |
| `scripts\askfred_check.py` | **34 passed, 0 failed** |
| `scripts\ai_pipeline_check.py` | **41 passed, 0 failed** |
| `scripts\phase5_features_check.py` | **58 passed, 0 failed** |
| `scripts\pdf_export_check.py` | **32 passed, 0 failed** |
| `scripts\annotations_check.py` | **35 passed, 0 failed** |
| `scripts\phase4_smoke_test.py` | **21 passed, 3 failed** — live Gemini calls blocked by the free-tier quota (`429` → `502`) |
| `scripts\seed_check.py` | all checks passed; synthetic and demo rows distinguished |
| `scripts\type_contract_check.py` | contract matches the API |
| `npx tsc --noEmit` | exit 0 |
| `npm run lint` | exit 0 |
| `npm run build` | exit 0 |
| uvicorn restart persistence | both demo meetings, audio hashes/sizes and 5 + 5 segments survived |
| MP3 verification | generated 1 s MP3 accepted (`audio/mpeg`, 8,611 bytes), streamed with `200`, then cleaned up |

### What `ami_demo_check.py` covers (67)
- Both audio and transcript assets exist
- WAV header, mono, 16 kHz, 16-bit, exact duration
- Provider JSON parses; only in-crop segments are imported
- Meeting exists, has audio, correct byte size and original name
- Attribution/CC BY 4.0/automatic-transcript text in the meeting description
- Full stream is WAV and byte-for-byte identical to the asset (SHA-256)
- Range request returns `206` and 1,024 bytes
- Transcript segment count, speaker labels, supplied text, ordering, non-estimated flags and in-crop
  timestamps
- Participants match the supplied speaker labels
- No summary and zero action items
- Importer second run creates/updates nothing
- Meeting count stays constant

### What `recording_upload_check.py` covers (22)

- Recording + TXT/VTT transcript upload in one request
- Audio metadata: original name, `audio/wav`, exact byte size
- Transcript persistence, speaker and measured-timestamp flags
- Full audio stream and range request
- Audio-only upload with no transcript and default owner participant
- Invalid MP3, invalid VTT and blank title validation
- No partial meeting left after failed upload
- Cleanup restores the starting meeting count

### Browser verification

- The AMI recording strip showed original filename, **WAV**, **1.9 MB** and **Ready**.
- The import modal accepted a WAV without a transcript and opened the new meeting with a 23.28 s
  audio player and an empty transcript state.
- The import modal also accepted a WAV plus pasted transcript text and reported “Meeting imported”
  with transcript stats.

### Existing regression

The synthetic seed was preserved. Tests that previously assumed exactly 8 meetings were updated to
compare against a captured baseline, so they work with or without the imported AMI demos.

---

## 8. Known limitations

1. **Automatic transcript quality** — the AMI demo transcripts are ASR output, not manually verified.
   Recognition errors may exist.
2. **Whole-second schema** — sub-second provider timestamps are rounded. The visible UI is
   second-based, matching the rest of Meetly.
3. **EN2009d crop/context mismatch** — the provider file has content beyond the 23.28 s crop; only
   the in-crop turns are imported.
4. **Meeting duration metadata is minute-based** — the meeting card shows `1m`; the exact duration is
   carried by the real audio and shown by the player (`1:02` / `0:23`).
5. **Session start time is not part of the supplied source data** — the AMI session dates are stored
   (11 Oct 2005 / 7 Nov 2005) at 00:00 as a date carrier, not as a claimed meeting start time.
5. **No live speech-to-text** — the app still does not transcribe audio automatically. The demos use
   supplied provider JSON; this is documented and not advertised as STT.
6. **Source mirror instability** — `groups.inf.ed.ac.uk` intermittently returned `503`; the importer
   uses cached assets, and re-downloads require retries.
7. **No endorsement** — AMI attribution does not imply endorsement by the corpus creators.

---

## 9. Manual steps / maintenance

```powershell
cd backend
.\.venv\Scripts\python.exe scripts\import_ami_demos.py
.\.venv\Scripts\python.exe scripts\ami_demo_check.py
```

To regenerate the excerpts, use the FFmpeg commands in section 3 with full source WAVs downloaded
from the original URLs. Do not commit the full originals; keep only the small licensed excerpts and
provider JSON with `ATTRIBUTION.md`.

The Phase 7 changes are in the working tree and are not committed.

---

## 10. Status

| Requirement | Status |
| --- | --- |
| Two real AMI recordings with exact crops | IMPLEMENTED AND TESTED |
| Matching timestamped transcripts | IMPLEMENTED AND TESTED |
| Transcript/speaker preservation | IMPLEMENTED AND TESTED |
| Idempotent demo import | IMPLEMENTED AND TESTED |
| No duplicate meetings/segments | IMPLEMENTED AND TESTED |
| Real audio storage and range streaming | IMPLEMENTED AND TESTED |
| Combined recording + optional transcript upload | IMPLEMENTED AND TESTED |
| Recording name/format/size/status display | IMPLEMENTED AND TESTED |
| Playback, seek, speed, sync | IMPLEMENTED AND TESTED |
| Persistence after restart | IMPLEMENTED AND TESTED |
| Existing seed meetings preserved | IMPLEMENTED AND TESTED |
| Attribution in UI and docs | IMPLEMENTED AND TESTED |
| Automatic speech-to-text | NOT IMPLEMENTED (out of scope, not advertised) |
| Live Gemini on final run | BLOCKED BY EXTERNAL DEPENDENCY (quota) |
