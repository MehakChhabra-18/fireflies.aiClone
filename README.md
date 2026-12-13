# FireFlies AI Clone — Meeting Notes, Transcripts & Audio

A Fireflies.ai-inspired meeting intelligence application built for the Scaler SDE Full-Stack
assignment. Two independent applications talk over HTTP:

- **`frontend/`** — Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS and Lucide icons
- **`backend/`** — FastAPI, SQLAlchemy, SQLite and Pydantic, with Google Gemini for AI features

> The product name in the interface is **FireFlies AI Clone**. It is an original implementation and
> is not affiliated with Fireflies.ai. The SQLite file is still called `backend/meetly.db` and a few
> internal test scripts use `MEETLY_API`; those names are kept only so data and tooling from the
> earlier phases keep working and are never shown in the UI.

## Highlights

- **Public landing page** at `/` with the Fireflies-style hero, company logo strip, product sections,
  feature carousel, stats, integrations and G2-style awards. Every Get Started action goes straight to
  `/home`; there is no signup or login step.
- **Meetings library** with database-level debounced title search, participant/topic/date filters,
  newest/oldest sorting, URL-preserved filter state, six-row pagination with counts, participant
  names and status in date-grouped rows, and full create/edit/delete with toasts and error states.
- **Product-style shell** — narrow icon rail, workspace sidebar with Daily Brief/Meeting Prep/
  Scheduler/Task Manager/Gmail/Slack/Fred shortcuts, a searchable top bar, plan and capture controls,
  and a screenshot-matched Home composer with quick-action cards.
- **Home dashboard** at `/home` - AskFred composer with a real plus menu (upload/paste/create/schedule), Auto
  all/latest meeting scope, mic-to-import, four quick cards, backend recent meetings with skeleton,
  empty and error/retry states, real counts, a Get Started checklist with computed progress and a
  Help modal with shortcuts and working links.
- **Channel-style Meetings and Uploads** — My Meetings / All Meetings / Voice Agent Meetings /
  Uploads, date-grouped meeting cards, filter/search controls, a shared channels sidebar, a Create
  Channel modal with private channels, a real dotted drop zone and a My Uploads list backed by
  uploaded audio.
- **Bots workspace** — Bots sidebar, local bot list and empty state, Fred-style workspace composer
  backed by the same AskFred meeting answers, and a two-step Create Bot wizard with colour,
  background, outfit and name. Created bots persist in browser localStorage.
- **AI Skills and Voice Agents** — Discover/Active/Feed skills with enable toggles, a detail panel
  and a Slack connect strip; Discover/My Voice Agents with a hero, voice-cloning banner, agent cards
  and empty states. These surfaces are clearly labelled local UI demos.
- **Downloads and Invite** — a Downloads page with real meeting-packet exports, and an Invite
  teammates dialog from the rail (email delivery is a labelled local demo).
- **Assistant workspaces** — Daily Brief editor, Meeting Prep upcoming view, Scheduler booking-link
  claim, Task Manager with real meeting action items, Email Assistant draft, Slack Assistant preview
  and local Integrations connections.
- **Meeting detail / Notepad** with title, metadata and participants, a real audio player with a
  disabled no-recording state, Both/Summary/Transcript section switcher, speaker-labelled transcript
  with speaker filtering, search match navigation, active playback sync and incremental rendering for
  large transcripts, summary with key points, decisions, next steps, action items and topics/chapters,
  meeting-scoped Ask Fred, related Notebook notes, exports, edit/delete, and honest empty states for
  missing summaries, recordings or transcripts.
- **Transcript annotations** — highlight a turn, add or edit a comment, filter to annotated turns,
  jump to the timestamp, and remove a highlight. Stored in SQLite and scoped to the default user.
- **Real audio** — MP3/WAV upload with server-side MIME, extension, magic-byte and size validation;
  files are stored on the filesystem, streamed with HTTP range requests and played by a genuine
  `<audio>` element with play/pause, seek, speed, volume, loading, error and ended states. No timer
  simulation is used for playback. Transcript highlighting follows real playback; clicking a turn
  seeks the recording. Missing and corrupt recordings show specific errors. Verified with a 19.2 MB
  WAV and eight concurrent range requests.
- **Two real AMI Meeting Corpus demo excerpts** with matching automatic transcripts, persisted
  through the same upload/storage/playback pipeline (CC BY 4.0).
- **Transcript import** from TXT, WebVTT and JSON, or pasted text, with preview and transactional
  persistence.
- **Gemini summaries** validated with Pydantic and evidence-quoted, with overview, key points,
  decisions, next steps, action items and chapters; duplicate-safe regeneration that preserves an
  existing summary when Gemini fails, and a labelled local extractive fallback only when the meeting
  has no summary yet.
- **AskFred** grounded question answering over one meeting or the whole library, with validated
  timestamped references that deep-link into the player and a labelled local extractive fallback when
  Gemini is unavailable. Completed chats appear in the sidebar, where they can be reopened, pinned or
  deleted.
- **Exports** — transcript TXT, transcript WebVTT (measured timing only), summary Markdown and a
  formatted **PDF meeting packet** with metadata, summary, decisions, tasks, chapters, transcript
  and page numbers.
- **Notebook** — personal and meeting-linked notes with rich-text formatting, tags, pinning,
  search/filter/sort, explicit save with unsaved-change protection and meeting/transcript/summary
  links.
- **Global search** across titles, people, transcripts, summaries and topics, plus topic filtering.
- **Dark/light/system theme** saved in the browser.
- **Phase 6 PDF and annotation suites** (32 + 35 checks), a **67-check Phase 7 AMI demo suite**, a
  **48-check Phase 8 Notebook suite** and a **79-check AI summary pipeline suite** alongside the
  earlier regression suites.

## Technology stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js 16.5 (App Router, Cache Components), React 19.3, TypeScript 5, Tailwind CSS 4, lucide-react |
| Backend | Python 3.11+ (tested on 3.14), FastAPI 0.168, Starlette 1.10, SQLAlchemy 2.1, Pydantic 2, SQLite |
| AI | `google-genai` SDK, default model `gemini-3.5-flash-lite` |
| PDF | ReportLab 5.1 with bundled Vera fonts (`pypdf` for export tests) |
| Files | MP3/WAV recordings on the backend filesystem; metadata in SQLite |

## Architecture

```text
Browser (Next.js)
   │  fetch / FormData (NEXT_PUBLIC_API_URL)
   ▼
FastAPI routes (/api)
   │
   ├── meeting_service      queries, DTOs, CRUD, filters
   ├── search_service       SQL search + topic directory
   ├── export_service       TXT / VTT / Markdown generation from stored rows
   ├── pdf_export_service   paginated PDF meeting packet (ReportLab)
   ├── annotation_service   highlights/comments, ownership and validation
   ├── note_service         notes, tags, meeting links, HTML sanitization
   ├── audio_service        validation, safe storage, range streaming
   ├── transcript_parser    TXT / VTT / JSON parsing
   ├── transcript_import_service  transactional import
   ├── ai_service           Gemini summary pipeline + regeneration
   ├── askfred_service      retrieval, prompt, citation validation
   └── gemini.py            one shared Gemini client + error mapping
   ▼
SQLAlchemy models → SQLite (backend/meetly.db)
                 → backend/storage/audio/<generated-name>.mp3|.wav
```

- The frontend never sees the Gemini key or a filesystem path. It receives only
  `/api/meetings/{id}/audio` and generated metadata.
- Routes stay thin; business rules live in `app/services`.
- Errors use one envelope: `{"detail": "..."}` with status codes `404`, `409`, `413`, `422`, `502`,
  `503`, `504` where appropriate.

## Product research and audit

- [FIREFLIES_RESEARCH.md](FIREFLIES_RESEARCH.md) — public Fireflies.ai product/workflow research.
- [FIREFLIES_UI_AUDIT.md](FIREFLIES_UI_AUDIT.md) — page-by-page reference UI audit.
- [ASSIGNMENT_REQUIREMENTS.md](ASSIGNMENT_REQUIREMENTS.md) — company requirement checklist.
- [ASSIGNMENT_GAP_ANALYSIS.md](ASSIGNMENT_GAP_ANALYSIS.md) — feature matrix, verification evidence
  and remaining gaps.
- [IMPLEMENTATION_ROADMAP.md](IMPLEMENTATION_ROADMAP.md) — prioritized plan and approval gates.

## Project structure

```text
firefliesClone/
├── frontend/
│   ├── src/app/                     # routes: / (public landing), /home (app dashboard), /meetings,
│   │                                # /meetings/[id], /bots, /ai-skills, /voice-agents, /downloads,
│   │                                # /askfred, /search, /settings, /tasks, /daily-brief, /meeting-prep,
│   │                                # /scheduler, /email-assistant, /slack-assistant, /notebook,
│   │                                # /notebook/uploads, /analytics, /integrations
│   ├── src/components/
│   │   ├── landing/                 # marketing hero, mockups, carousel, integrations, awards, footer
│   │   ├── layout/ sidebar/ common/ # app chrome and UI primitives
│   │   ├── home/                    # greeting, AskFred composer, recent meetings
│   │   ├── meetings/                # channel list, filters, create/edit/delete dialogs
│   │   ├── bots/                    # Bots sidebar, workspace and Create Bot wizard
│   │   ├── skills/ voice/           # AI Skills and Voice Agents local UI surfaces
│   │   ├── meeting-detail/          # player, transcript, annotations, summary, tasks, chapters
│   │   ├── notebook/                # Notes page, uploads/channels, rich-text editor, tags
│   │   ├── assistant/              # Daily Brief, Meeting Prep, Scheduler, tasks, email/Slack
│   │   ├── integrations/           # local integration connection cards
│   │   ├── import/                  # dropzone, preview, import modal
│   │   ├── askfred/ search/ settings/
│   ├── src/hooks/                   # queries, media player, AskFred, theme inputs
│   ├── src/lib/api.ts               # the only module that knows the backend URL
│   └── src/types/                   # API contracts
├── backend/
│   ├── app/api/routes/              # health, meetings, annotations, audio, exports, search, askfred
│   ├── app/core/config.py           # env-driven settings
│   ├── app/database/
│   │   ├── session.py               # engine, FK pragma, session factory
│   │   ├── migrations.py            # additive ALTER TABLE only
│   │   ├── seed.py / seed_*.py      # idempotent 8-meeting synthetic seed
│   ├── app/models/                  # User, Meeting, Participant, TranscriptSegment,
│   │                                # TranscriptAnnotation, Note, Tag, Summary, ActionItem,
│   │                                # Topic + link tables
│   ├── app/schemas/                 # camelCase HTTP contracts
│   ├── app/services/                # domain logic (see architecture)
│   ├── app/api/routes/              # meetings, notes, annotations, audio, exports, search, AskFred
│   ├── scripts/                     # demo importer + live/offline verification suites
│   ├── demo_assets/ami/             # two CC BY 4.0 AMI excerpts + provider JSON + attribution
│   ├── storage/audio/               # uploaded recordings (git-ignored)
│   └── requirements.txt
├── README.md
├── PHASE1_REPORT.md … PHASE4_REPORT.md
├── PHASE6_REPORT.md
├── PHASE7_REPORT.md
└── FINAL_COMPLETION_REPORT.md
```

## Database design

| Entity | Key fields | Relationships |
| --- | --- | --- |
| `users` | id, name, email (unique) | one-to-many `meetings` |
| `meetings` | id, owner_id, title, description, starts_at, duration_minutes, status, audio metadata | owner; many-to-many participants and topics; one-to-many segments, action items; one summary |
| `participants` | id, name, email (unique), title | many-to-many meetings; referenced by segments and tasks |
| `transcript_segments` | id, meeting_id, sequence, speaker_name, participant_id, start/end seconds, text, timestamps_estimated | belongs to a meeting; optional participant |
| `transcript_annotations` | id, meeting_id, segment_id, user_id, is_highlighted, comment | one per segment/user; cascades with the meeting and segment |
| `notes` | id, user_id, meeting_id (nullable), title, sanitized HTML content, category, is_pinned, source, source_segment_id/timestamp | user-owned; meeting link uses `SET NULL` |
| `tags` | id, user_id, name (unique per user) | normalized vocabulary |
| `note_tags` | note_id, tag_id | many-to-many note/tag link; cascades from either side |
| `summaries` | id, meeting_id (unique), content, key_points, decisions, next_steps, generated_by | one per meeting |
| `action_items` | id, meeting_id, title, description, assignee_id, due_date, status, position | meeting; optional participant assignee |
| `topics` | id, name (unique) | many-to-many meetings |
| `meeting_participants` | meeting_id, participant_id, role | join table |
| `meeting_topics` | meeting_id, topic_id, description, start/end seconds | join table; chapter data is per meeting |

- **Foreign keys** use `ON DELETE CASCADE` for meeting children and association rows, `SET NULL`
  for segment/task participant references.
- SQLite foreign-key enforcement is enabled on every connection (`PRAGMA foreign_keys=ON`).
- **Indexes** cover owner+start time, meeting start time, transcript `(meeting_id, start_seconds)`,
  participant email, task status/assignee, topic name, both join-table reverse lookups and
  `transcript_annotations` by meeting/user and segment.
- Deleting a meeting also removes topics left with no meeting and participants referenced by
  nothing, so imports and test runs do not leak rows. People shared with other meetings stay.
  Annotations cascade with both the meeting and the transcript segment.
- **Schema migrations are additive only.** `app/database/migrations.py` checks `PRAGMA table_info` and
  adds missing columns (`description`, chapter timing, `generated_by`, `key_points`,
  `timestamps_estimated`, audio metadata), and creates the annotation table with `checkfirst=True` for
  existing databases. It never drops or rewrites existing data. A separate idempotent data migration
  renames only legacy participant/user email domains, and seeded summaries created before key points
  existed are backfilled from the seed definitions only while they remain untouched demo text.
  demo email domains (`@meetly.*` → `@firefliesclone.app`) and skips any address that already exists.
- The synthetic seed library (8 meetings, 192 segments, 8 summaries, 36 action items, 12
  participants, 29 topics) is inserted only when the owner has no meetings. Two additional real
  AMI demo meetings (10 segments, 3 speaker-label participants) are added by the idempotent demo
  importer; total after import is **10 meetings, 202 segments, 15 participants**.

## Setup

Prerequisites: Node.js 20+ (tested 24), Python 3.11+ (tested 3.14), npm.

### Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
copy .env.example .env
# edit .env: add GEMINI_API_KEY if you want live AI
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

Health check: <http://127.0.0.1:8000/api/health> · API docs: <http://127.0.0.1:8000/docs>

### Frontend

```powershell
cd frontend
npm install
npm run dev        # http://localhost:3000
```

Production:

```powershell
npm run build
npm start
```

### Environment variables

| Variable | Where | Default | Purpose |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | `frontend/.env.local` | `http://127.0.0.1:8000` | Backend base URL |
| `ALLOWED_ORIGINS` | `backend/.env` | `http://localhost:3000`, `http://127.0.0.1:3000` | CORS allow-list |
| `DATABASE_URL` | `backend/.env` | `sqlite:///./meetly.db` | SQLAlchemy URL |
| `AUDIO_STORAGE_DIR` | `backend/.env` | `backend/storage/audio` | Folder for uploaded recordings; use an absolute mounted path in deployment |
| `MAX_AUDIO_UPLOAD_MB` | `backend/.env` | `50` | Per-file upload limit (enforced while streaming) |
| `GEMINI_API_KEY` | `backend/.env` | empty | Server-side only; never sent to the browser |
| `GEMINI_MODEL` | `backend/.env` | `gemini-3.5-flash-lite` | Any Gemini text model available to the key; a retired/quota-exhausted model automatically retries on the lite fallback |
| `GEMINI_TIMEOUT_SECONDS` | `backend/.env` | `25` | Per-request Gemini timeout |
| `GROQ_API_KEY` | `backend/.env` | empty | First OpenAI-compatible fallback; leave empty to disable |
| `GROQ_MODEL` | `backend/.env` | `qwen/qwen3.8-27b` | Groq chat model |
| `VECTORMIND_API_KEY` | `backend/.env` | empty | Second fallback (invite-only); `VM_API_KEY` is accepted as an alias |
| `VECTORMIND_MODEL` | `backend/.env` | `gpt-6-luna` | VectorMind model id (`gpt-5.4-mini` is faster) |
| `VECTORMIND_TIMEOUT_SECONDS` | `backend/.env` | `45` | Per-request VectorMind timeout |

`backend/.env` is git-ignored and `backend/.gitignore` also ignores `storage/`, `*.db` and
`__pycache__`. `.env.example` contains placeholders only.

### Gemini setup

1. Create a key at <https://aistudio.google.com/apikey>.
2. Put it in `backend/.env` as `GEMINI_API_KEY=...` (never in frontend code or Git).
3. Leave `GEMINI_MODEL` empty to use `gemini-3.5-flash-lite`, or set another model your key can use.
4. Restart the backend. Without a key the app still works: seeded summaries display, imports work,
   and summary/AskFred requests use the clearly labelled local extractive fallback.

### VectorMind fallback setup

VectorMind is an invite-only, OpenAI-compatible API used when Gemini and Groq are unavailable:

1. Ask <support@vectormind-ai.tech> for an early-access key. Keys look like `sk-vm-…`.
2. Add it to `backend/.env` (the `VM_API_KEY` alias also works):
   ```env
   VECTORMIND_API_KEY=sk-vm-...
   VECTORMIND_MODEL=gpt-6-luna
   VECTORMIND_BASE_URL=https://api.vectormind-ai.tech/v1
   VECTORMIND_TIMEOUT_SECONDS=45
   ```
3. Restart the backend. Summaries, AskFred and the site assistant now try
   **Gemini → Groq → VectorMind → local extractive** in that order.
4. On Render/Vercel, add the same variables in the backend service's Environment tab. Never put the
   key in `NEXT_PUBLIC_*` variables or frontend code.

If VectorMind is busy or rate-limited it retries once, then the request continues to the labelled
local fallback so the user still gets a usable summary instead of an error. Generated summaries record
the provider that answered (for example `vectormind:gpt-6-luna`).

Gemini's free tier is limited to **20 generate-content requests per day** per model/project. When
that quota is exhausted the API returns `429 RESOURCE_EXHAUSTED`; this app retries the same request
on `gemini-3.5-flash-lite`, then Groq, and finally saves a clearly labelled local extractive
summary/AskFred answer instead of pretending it is AI.

## Audio storage and playback

- `POST /api/meetings/{id}/audio` accepts multipart `file` (MP3 or WAV only), checks the extension
  and leading bytes (`ID3`/MPEG frame sync or `RIFF…WAVE`), enforces `MAX_AUDIO_UPLOAD_MB` while
  streaming, and stores the file under a generated name (`<meeting-id>-<random>.<ext>`).
  The client filename is kept only as display metadata.
- `POST /api/meetings/upload` creates a meeting from a recording plus an **optional** matching
  transcript in one request. It accepts the same MP3/WAV validation, optional TXT/VTT/JSON content,
  title, date, duration and participants. If audio attachment fails, the newly created meeting is
  removed so no partial meeting is left behind.
- The player displays the original recording name, **format**, **file size** and **Ready/Loading/
  Playback error** status, plus current time and total audio duration.
- `GET /api/meetings/{id}/audio` serves the recording inline with `Accept-Ranges: bytes`; Starlette
  answers range requests with `206 Partial Content`, so browser seeking is efficient.
- `DELETE /api/meetings/{id}/audio` removes the file and clears the metadata. Deleting a meeting
  removes its recording too.
- Missing metadata or a file deleted from disk yields a clear `404`, not a server path.
- The frontend player is a real `<audio>` element driven by `loadedmetadata`, `timeupdate`, `play`,
  `pause`, `seeking`, `seeked`, `ended` and `error`. Volume, speed and seek controls call the
  element directly. When no recording is attached, transport controls are disabled and the player
  asks for an MP3 or WAV; no timer simulation is used.
- Transcript ↔ audio sync: `timeupdate` updates the active turn; the transcript auto-scrolls while
  playing; clicking a turn seeks the recording. Time updates are throttled to 0.1 s to limit
  re-renders. If a transcript runs past the end of the recording the player says so.

### AI meeting summary (Gemini)

`POST /api/meetings/{id}/generate-summary` runs the same pipeline as the Notepad panel:

1. Load the meeting transcript with exact `t=` seconds per turn.
2. Ask Gemini for one JSON object containing overview, key points, decisions, next steps, action
   items and topics. If Gemini is unavailable, the same request is retried through Groq and then
   VectorMind.
3. Validate the shape with Pydantic; one malformed item is dropped without discarding the rest.
4. **Ground every narrative claim in a quote.** Key points, decisions, next steps and action items
   must include a verbatim transcript excerpt. The server normalizes punctuation/spacing and drops
   any item whose quote is not actually present, so a model cannot persist an invented decision or
   task.
5. Resolve assignees by exact participant name only; an unknown name stays unassigned, never a
   fabricated person.
6. Snap chapter starts to a real transcript turn, drop chapters outside the transcript and clamp ends
   to the transcript length, so every displayed timestamp is a real utterance.
7. Persist the summary, action items and topic links in one transaction. Existing tasks are matched
   by title so regeneration never duplicates them, and user edits are never overwritten.

Failure behavior is explicit and safe:

- Malformed JSON, validation failure or a database error returns an error and leaves all existing
  data unchanged.
- If every AI provider is unavailable (missing keys, quota, timeout) **and the meeting already has a
  summary**, the request returns an error explaining the provider failures and leaves the existing
  summary unchanged. Nothing is replaced.
- If every AI provider is unavailable **and the meeting has no summary**, the service saves a
  deterministic local extractive summary labelled `local-extractive`, with a `notice` explaining
  that it quotes transcript wording and is not AI-written. The user always gets a usable result.

The UI shows a “Generating AI summary” status with skeleton rows for a first summary, a
“Regenerating…” state that keeps the current summary visible, an error banner, an amber notice for a
local fallback, and explicit empty copy for key points, decisions and next steps that were not found.


### AMI Meeting Corpus demo recordings (real audio, automatic transcripts)

The library includes **two real recordings** excerpted from the **AMI Meeting Corpus**, created by
the **AMI Consortium / University of Edinburgh** and licensed **CC BY 4.0**. The app is not
affiliated with or endorsed by the corpus creators.

| Demo | Source meeting | Excerpt | Duration | Speakers |
| --- | --- | --- | --- | --- |
| Single speaker | `IN1014` | 1050.22–1112.23 s | 62.01 s | `SPEAKER_00` |
| Two speakers | `EN2009d` | 4941.96–4965.24 s | 23.28 s | `SPEAKER_00`, `SPEAKER_01` |

- Audio is the `Mix-Headset` signal, cropped with FFmpeg as 16 kHz mono 16-bit PCM WAV without
  changing the source sample rate or channel layout.
- Transcripts come from the supplied WhisperX sample `provider.json` files:
  <https://whisperx.app/samples/whisperx/human-solo/provider.json> and
  <https://whisperx.app/samples/whisperx/human-conversation/provider.json>.
- **These transcripts are automatic speech recognition output, not manually verified and not
  error-free.** Supplied words, speaker labels and timestamps are preserved; sub-second timestamps
  are rounded to the existing whole-second schema.
- `EN2009d_provider.json` contains 25 segments up to 96.1 s, while the supplied crop is 23.28 s.
  Only the first five segments that begin inside the crop are imported; the rest lie outside the
  audio and are not presented as part of this excerpt.
- No summary, decisions, action items or extra dialogue were generated for these demos.
- Full source, crop and license details are in `backend/demo_assets/ami/ATTRIBUTION.md`; the
  meeting detail page also shows an **AMI demo · CC BY 4.0 · automatic transcript** badge.

Re-run the idempotent importer (never duplicates meetings or segments):

```powershell
cd backend
.\.venv\Scripts\python.exe scripts\import_ami_demos.py
.\.venv\Scripts\python.exe scripts\ami_demo_check.py
```

The demo recordings are deliberately small excerpts. The original full AMI files are not committed.
The upstream Edinburgh mirror can return intermittent `503` responses; retry range requests or
downloads. No synthetic TTS audio is labelled as a real meeting.

## Transcript import

`Import` in the Meetings Library (or **Capture → Upload a transcript**) opens a modal with
drag-and-drop/browse and paste tabs plus an optional **recording** picker. You can import a transcript,
an MP3/WAV recording, or both. A preview shows the detected transcript format, timing mode, speakers
and first turns; nothing is saved until **Import meeting**. Audio-only imports create the meeting and
attach the recording; transcript imports without audio keep the existing preview/parser flow.

| Format | Detection | Notes |
| --- | --- | --- |
| `.txt` | `auto` or `txt` | `Speaker: text` starts a turn; unlabelled lines continue the current speaker. No timing → estimated timing, flagged in the API and UI. |
| `.vtt` | `auto` or `vtt` | Requires the `WEBVTT` header. Cue timings become measured `startSeconds`/`endSeconds`; `<v Name>` voice tags or `Name:` prefixes give the speaker; markup is stripped and entities decoded. |
| `.json` | `auto` or `json` | Validated by Pydantic; wrong shapes return `422` with a field path such as `segments.0.startSeconds`. |

```json
{
  "title": "Optional title",
  "segments": [
    { "speaker": "Priya Nair", "text": "Welcome everyone.", "startSeconds": 0, "endSeconds": 4 }
  ]
}
```

A bare top-level list of segments is also accepted. `startSeconds`/`endSeconds` must appear
together and `endSeconds > startSeconds`. Import writes the meeting, participants and every segment
in **one transaction**; any failure rolls everything back.

## API reference

Base URL `http://127.0.0.1:8000`; all routes below are under `/api`.

### Meetings and related data

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Liveness |
| `GET` | `/meetings` | List (`search`, `participant`, `topic`, `start_date`, `end_date`, `sort=newest\|oldest`, `page`, `limit`) |
| `POST` | `/meetings` | Create (201) |
| `GET` | `/meetings/{id}` | Detail with participants and topics |
| `PATCH` | `/meetings/{id}` | Partial metadata/participant/topic update |
| `DELETE` | `/meetings/{id}` | Delete (204; children, audio and orphaned tags cleaned) |
| `GET` | `/meetings/{id}/summary` | Stored summary (404 if none) |
| `GET` | `/meetings/{id}/transcript` | Ordered segments |
| `GET` | `/meetings/{id}/action-items` | Action items |
| `POST` | `/meetings/{id}/action-items` | Add an action item (201) |
| `PATCH` | `/action-items/{id}` | Edit fields or set `open` / `in_progress` / `done` |
| `GET` | `/meetings/{id}/topics` | Topics; chapters with timing first |
| `GET` | `/participants` | Participant directory |
| `GET` | `/topics` | Topic directory with meeting counts |
| `POST` | `/meetings/{id}/generate-summary` | Gemini summary/regeneration |

### Audio

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/meetings/{id}/audio` | Upload/replace MP3/WAV (201); `413` over size limit, `422` bad type/content |
| `GET` | `/meetings/{id}/audio` | Stream inline; supports `Range` (`206`); `404` if missing |
| `DELETE` | `/meetings/{id}/audio` | Remove recording (204) |

### Import, search, exports, annotations, AskFred

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/meetings/import/preview` | Parse without saving |
| `POST` | `/meetings/import` | Transactional import (201) |
| `GET` | `/search?q=` | SQL search across titles, people, transcripts, summaries and topics |
| `GET` | `/meetings/{id}/export/transcript?format=txt\|vtt` | Transcript download; VTT requires measured timing (`409` otherwise) |
| `GET` | `/meetings/{id}/export/summary?format=md` | Markdown summary, tasks and chapters |
| `GET` | `/meetings/{id}/export/pdf` | Full formatted PDF meeting packet |
| `GET` | `/meetings/{id}/export/availability` | Which downloads are meaningful |
| `POST` | `/meetings/upload` | Create a meeting from a recording + optional transcript (multipart, 201) |
| `GET` | `/meetings/{id}/annotations` | Highlights and comments in transcript order |
| `POST` | `/meetings/{id}/annotations` | Create or upsert a segment highlight/comment (201) |
| `PATCH` | `/annotations/{id}` | Edit the comment or toggle the highlight |
| `DELETE` | `/annotations/{id}` | Delete the annotation (204) |
| `POST` | `/askfred` | Grounded answer for one meeting or all meetings |

### Notebook notes and tags

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/notes` | List (`q`, `category=personal\|meeting`, `pinned`, `tag`, `sort=updated\|created\|title`, `page`, `limit`) |
| `POST` | `/notes` | Create a note with optional meeting/segment link, tags and pin (201) |
| `GET` | `/notes/{id}` | Note with meeting summary and tags |
| `PATCH` | `/notes/{id}` | Edit content/title, pin, replace tags or link/unlink a meeting |
| `DELETE` | `/notes/{id}` | Delete the note and its tag links (204) |
| `GET` | `/tags` | Tag directory with note counts |
| `POST` | `/tags` | Create or reuse a normalized tag (201) |
| `DELETE` | `/tags/{id}` | Delete a tag; notes remain (204) |

Notes store sanitized HTML. The backend allow-lists headings, inline emphasis, lists, checklists and
`http`/`https`/`mailto` links; scripts, event handlers, styles and `javascript:` URLs are stripped
before persistence. `category` is derived (`meeting` when a meeting is linked, otherwise `personal`),
so unlinking a note keeps the note and makes it personal. Tags are lowercased, whitespace-normalized,
de-duplicated per note and unique per user. Deleting a meeting detaches its notes (`meeting_id`
becomes `NULL`) and resets meeting/transcript provenance; the notes themselves are preserved.

`POST /askfred` accepts `{ question, meetingId?, history? }` and returns `answer`, `basis`
(`explicit` / `inferred` / `not_found`), `scope`, `references[]` and `model`. References are
validated against the context actually supplied; invented labels/timestamps are dropped, an
explicit claim without a citation is downgraded to inferred, and a question with no matching
context is answered without calling Gemini.

`POST /meetings/{id}/annotations` accepts `{ segmentId, isHighlighted?, comment? }` and upserts the
single annotation for that segment/user. `PATCH /annotations/{id}` accepts either field; sending
`comment: null` clears the comment. An annotation with no highlight and no comment is rejected with
`422` — delete it via `DELETE /annotations/{id}` instead.

## AskFred details

- Retrieval is lexical over transcript turns, summaries, action items and participants, with
  neighbouring turns for context and character budgets for both one meeting and the whole library.
- Each meeting is labelled `M1..Mn`; the model must cite a label plus `start_seconds`. References
  resolve to real meeting titles, speakers and timestamps and link to
  `/meetings/{id}?t={seconds}`.
- Emails and internal meeting ids are never put in the prompt.
- Completed conversations are saved in this browser and appear under **Chats** in the sidebar. Each
  chat can be reopened, pinned or deleted; pinned chats sort first.
- A question handed from the Home composer (`/askfred?q=…`) is asked automatically.

## Search, exports and themes

- Global search (top bar or `⌘K` / `Ctrl+K`) runs as SQL `EXISTS` subqueries, not by downloading the
  library. Results show which part matched and a short excerpt; transcript hits link to the start
  second.
- Export uses stored rows on the server. Transcript TXT marks estimated times with `~`; VTT is
  refused for estimated-only transcripts so it cannot misrepresent timing. Summary Markdown includes
  overview, decisions, next steps, action items and chapters. **PDF export** uses ReportLab and
  includes metadata, summary/decisions/next steps, action items with assignee/due/status, topics and
  chapters, the full transcript and a page-number footer. Missing sections are stated explicitly
  rather than filled with placeholder data.
- Settings offers Dark / Light / System, applied through CSS tokens, saved in `localStorage` and
  applied before hydration to avoid a flash.

## Transcript annotations

- Hover or focus a transcript turn to reveal the highlighter and comment actions. Highlighting is a
  single toggle; comments open in a dialog and can be edited or deleted.
- One annotation per segment per user stores the highlight flag and optional comment. Removing a
  highlight keeps an existing comment; deleting the comment keeps an existing highlight. An
  annotation with neither is rejected with `422` (delete it instead).
- The transcript header shows highlight/comment counts and a **Highlights only** filter. Clicking a
  turn still seeks the player, and annotations are returned in transcript order.
- Reads/writes are scoped to the existing default owner; no login is introduced.

## Notebook

- The dashboard supports search across titles and note HTML, All/Meeting/Personal/Pinned filters,
  tag filtering and updated/created/alphabetical sorting, with pinned notes first.
- Notes use a lightweight `contentEditable` editor with headings, bold, italic, underline, bullet and
  numbered lists, checklists and links. Saves are explicit; closing with unsaved changes asks for
  confirmation. Saved HTML is rendered only after the backend sanitizes it.
- A note can be linked to any meeting through a searchable selector, unlinked without deleting it,
  and opened from the card/view dialog (with the transcript timestamp when one exists).
- Meeting detail offers **Add to Notebook**, **Save summary to Notebook** and a per-transcript-turn
  **Save to notebook** action that prefills the meeting, quote and timestamp.
- Tags are normalized and shared per user; notes and tags persist in SQLite and survive a restart.
- `/notebook/uploads` adds the channel-style Notebook workspace: search channels, meeting filters,
  Uploads with a NEW badge, local channel creation, the recording upload flow, and an inline Ask
  Fred panel with upload-aware suggestions. The rail's **Meetings** icon opens this workspace;
  **My Meetings** and **All Meetings** in the channel sidebar open the meeting library.

## Testing

Run against a live backend on port 8000. Suites share the live database, so run them **one at a
time**.

```powershell
cd backend
.\.venv\Scripts\python.exe scripts\import_ami_demos.py       # idempotent AMI demo import
.\.venv\Scripts\python.exe scripts\ami_demo_check.py         # 67 checks: assets, API, sync data, idempotency
.\.venv\Scripts\python.exe scripts\recording_upload_check.py # 22 checks: combined upload + validation
.\.venv\Scripts\python.exe scripts\smoke_test.py             # 60 checks
.\.venv\Scripts\python.exe scripts\phase3_smoke_test.py      # 24 checks
.\.venv\Scripts\python.exe scripts\phase4_smoke_test.py      # 32 checks (3 need live Gemini)
.\.venv\Scripts\python.exe scripts\phase5_features_check.py  # 58 checks: audio, exports, search, topics
.\.venv\Scripts\python.exe scripts\pdf_export_check.py       # 32 checks: PDF sections, long pages, errors
.\.venv\Scripts\python.exe scripts\annotations_check.py      # 35 checks: highlights, comments, cascade
.\.venv\Scripts\python.exe scripts\notebook_check.py         # 48 checks: notes, tags, sanitization, links, cascade
.\.venv\Scripts\python.exe scripts\phase4_import_check.py    # 48 checks, offline
.\.venv\Scripts\python.exe scripts\askfred_check.py          # 34 checks, mocked Gemini
.\.venv\Scripts\python.exe scripts\ai_pipeline_check.py      # 41 checks, mocked Gemini
.\.venv\Scripts\python.exe scripts\seed_check.py
.\.venv\Scripts\python.exe scripts\type_contract_check.py
.\.venv\Scripts\python.exe scripts\db_counts.py
```

Phase 4 smoke keeps one imported meeting for the restart check:

```powershell
.\.venv\Scripts\python.exe scripts\phase4_smoke_test.py --verify
.\.venv\Scripts\python.exe scripts\phase4_smoke_test.py --cleanup
```

Live Gemini checks (need a key with quota):

```powershell
.\.venv\Scripts\python.exe scripts\ai_live_check.py        # temp DB, never touches meetly.db
.\.venv\Scripts\python.exe scripts\askfred_live_check.py
```

Frontend:

```powershell
cd frontend
npx tsc --noEmit
npm run lint
npm run build
```

Status at the time of the final report: all offline/mocked suites, the Phase 5/6/7/8 suites, the
Notebook suite and the frontend checks pass. `phase4_smoke_test.py` now reports **32 passed, 0
failed** because unavailable/quota-blocked Gemini requests use the labelled local extractive
fallback. Live Gemini itself remains quota-blocked on the current free-tier key.

## Demo walkthrough

1. Open `/` — the product-style workspace opens on the prompt composer with the icon rail, workspace
   sidebar and quick-action cards. Clicking the smile toggles the appearance.
2. `/meetings` — the library shows the 8 synthetic meetings plus the 2 real AMI demo meetings; search
   "checkout", filter by participant or topic, change sort, load more.
3. Open an AMI demo — real audio plays, seek and speed work, and clicking a turn seeks the recording.
4. Open a synthetic meeting — play the transcript clock (no audio) or click a turn, search the
   transcript, inspect summary/chapters/tasks, export TXT/VTT/Markdown or **Export PDF**.
5. **Highlight and comment** — hover a transcript turn, click the highlighter, add a comment, then
   refresh the page; use **Highlights only** to review annotations and click a turn to seek.
6. **Attach recording** on any synthetic meeting — upload an MP3/WAV and watch the active turn follow.
7. **Import** — drop a VTT or paste text, check the preview, import, open the meeting.
8. **Notebook** — open `/notebook`, create a formatted note, pin it, add tags and link a meeting;
   then use **Save summary to Notebook** or a transcript turn's **Save to notebook** action and
   confirm the note appears with the timestamp link.
9. **Notebook uploads** — open `/notebook/uploads`: search and create channels, click **Upload
   Meeting** to import a recording, and ask the inline Ask Fred panel about uploaded recordings.
10. `/askfred` — ask a question scoped to one meeting or all meetings; Gemini is used when
   available, otherwise the answer is labelled as a local extractive fallback.
11. `/search?q=checkout` — inspect cross-meeting search hits.
12. `/settings` — switch Dark/Light/System and confirm the choice survives a reload.
13. **Assistant workspaces** — edit a Daily Brief, open Meeting Prep, claim the Scheduler booking
    link, add and complete a Task Manager task, edit the Email Assistant draft, test the Slack
    Assistant command, and connect apps on `/integrations`.

The eight synthetic seed meetings have no audio, so their transcript clock runs in preview mode; the
two AMI demos always use their real recordings.

## Known limitations

1. **Live AI uses Groq as the working fallback.** Gemini's free-tier daily quota is exhausted
   (20 requests/day) on the current key, so summaries and AskFred use Groq
   (`qwen/qwen3.8-27b`). Groq's free tier also caps output at 1000 tokens/minute: a single
   summary/regeneration works, but rapid repeated regenerations can return a rate-limit message.
   If both providers are unavailable, the app shows a clearly labelled local extractive answer.
2. **The AMI demo transcripts are automatic model output, not manually verified.** Recognition
   errors may exist; supplied words, labels and timestamps are preserved and sub-second values are
   rounded to the existing whole-second schema.
3. **No automatic speech-to-text or meeting-bot capture.** Only transcript import, cached transcript
   data and manual audio upload are supported; capture buttons honestly say "Coming soon".
4. **AskFred chat history is stored in browser localStorage**, not the backend. It is available on
   this browser/profile only; the pin/delete controls affect that local list.
5. **Estimated timestamps are estimates** from word counts, flagged as such and marked `~` in TXT.
6. **Participants match on email or exact case-insensitive name.** "Priya" does not guess
   "Priya Nair".
7. **No authentication.** A single default owner (`mehak@firefliesclone.app`) owns the library.
8. **Browsers play MP3/WAV**; unsupported codecs show the player error state.
9. **AMI meeting cards show minute-rounded duration** (`1m`); the player shows the exact audio
   duration. The supplied source does not include a meeting start time, so the AMI session date is
   stored at 00:00 as a date carrier, not as a claimed start time.
10. **One annotation per transcript segment per user.** A segment has a single highlight flag and a
    single comment; replying in threads is not implemented.
11. **PDF fonts cover Latin text.** ReportLab's bundled Vera font is used; uncommon scripts may need
    a custom TTF for perfect rendering.
12. **Analytics is an honest placeholder**, not a fake dashboard. Notebook, Task Manager, Daily
    Brief, Meeting Prep, Scheduler, Email Assistant, Slack Assistant and Integrations are implemented.
13. **Deployment is not performed here.** The next section lists what a host needs.
14. **Assistant data is browser-local.** Daily Brief text, booking-link claim, personal tasks,
    integration toggles and chat history use localStorage; meeting action items remain in SQLite.
15. **Integrations are local demo connections.** No OAuth flow is performed, and Email/Slack
    Assistant actions explain that an inbox or workspace must be connected before sending.
16. **Notebook channels are browser-local.** Channel creation and search work, but channels are not
    synced to SQLite or shared across devices.
17. **Bots, AI Skills and Voice Agents are local UI demos.** Created bots persist in browser
    localStorage (`meetly-bots`), and the Bots composer answers through the real AskFred backend over
    saved meetings. Skill toggles, skill runs, live calls, voice cloning and agent setup do not
    execute backend work and say so in the UI.
18. **Invite delivery is not connected.** The rail Invite dialog validates an email and confirms
    locally; no email is sent.
19. **Three sample recordings are synthetic TTS, not Google Meet captures.** Project Planning,
    Client Discussion and Technical Team are generated locally with Microsoft SAPI (David/Zira),
    labelled in the meeting description, and seeded with matching transcripts, summaries, action
    items and topics. The audio assets live in `backend/assets/sample_meetings/`.
20. **Google Drive import requires OAuth credentials.** The OAuth/Drive structure and UI are
    implemented; without `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` the app shows the exact setup
    and keeps working. See `DEPLOYMENT.md` for the Google Cloud and redirect-URI steps. Live OAuth
    and Drive access cannot be tested without those credentials.

## Assumptions

- **Single default user.** The assignment allows assuming a logged-in user. There is no login,
  session or team sharing; a single owner (`mehak@firefliesclone.app`) owns the library.
- **AI may be seeded, mocked or LLM-generated.** Gemini is the primary provider and Groq is the
  live fallback. If both are unavailable, the app labels a local extractive answer instead of
  inventing content.
- **Placeholders are intentional.** Real-time call capture, speech-to-text, OAuth integrations,
  live voice agents and team collaboration are out of scope and are marked as such.
- **SQLite and local audio.** A deployed instance needs a persistent disk, or you can move
  `DATABASE_URL` to Postgres and audio to object storage.
- **Browser-local assistant data.** Chat history, daily briefs, personal tasks, integration
  toggles, bots and notebook channels use `localStorage`, not SQLite.

## Deployment

The repository is public at
<https://github.com/MehakChhabra-18/fireflies.aiClone>. The only remaining submission item is the
**hosted demo URL**. The included `render.yaml` and `DEPLOYMENT.md` make that a few clicks.

### Option A — Render (backend + frontend)

1. Push the repository to GitHub (already done).
2. In Render: **New → Blueprint**, select the repository, and apply `render.yaml`.
3. Set `GEMINI_API_KEY` and `GROQ_API_KEY` as secret environment variables.
4. When the backend is live, set the frontend's `NEXT_PUBLIC_API_URL` to the backend URL, and set
   the backend's `ALLOWED_ORIGINS` to `["https://<frontend-url>"]`.
5. Redeploy the frontend so the build picks up `NEXT_PUBLIC_API_URL`.
6. Open the frontend URL, verify `GET /api/health`, and run through the demo.

### Option B — Vercel + Render

- Deploy `backend/` to Render as a Python web service with a persistent disk (see `DEPLOYMENT.md`).
- Deploy `frontend/` to Vercel with `NEXT_PUBLIC_API_URL=https://<backend-url>`.
- Set `ALLOWED_ORIGINS` on the backend to the Vercel URL.

### Required environment variables

```env
DATABASE_URL=sqlite:////var/data/meetly.db
AUDIO_STORAGE_DIR=/var/data/audio
ALLOWED_ORIGINS=["https://<frontend-url>"]
GEMINI_API_KEY=<secret>
GROQ_API_KEY=<secret>
GROQ_MODEL=qwen/qwen3.8-27b
NEXT_PUBLIC_API_URL=https://<backend-url>
```

No hosted deployment is claimed in this environment; `DEPLOYMENT.md` contains the exact steps.

## Phase history

| Phase | Scope | Status |
| --- | --- | --- |
| 1 | Shell, navigation, Home, UI primitives, FastAPI health | done |
| 2 | Meetings schema, seed, CRUD/search/filter/sort/pagination UI | done — `PHASE2_REPORT.md` |
| 3 | Meeting detail, transcript/search, action items, chapters, Gemini summaries | done — `PHASE3_REPORT.md` |
| 4 | TXT/VTT/JSON import, AskFred, verified live Gemini | done — `PHASE4_REPORT.md` |
| 5 | Real audio, exports, global search, topic filters, theme, rebrand, final audit | done — `FINAL_COMPLETION_REPORT.md` |
| 6 | PDF meeting packets, transcript highlights/comments, annotation API | done — `PHASE6_REPORT.md` |
| 7 | Two real AMI Meeting Corpus audio excerpts with automatic transcripts, idempotent importer, attribution | done — `PHASE7_REPORT.md` |
