# Phase 3 Report: Meeting Detail + Gemini AI

## 1. Summary

Phase 3 adds the meeting detail experience at `/meetings/[id]` and AI-generated meeting
intelligence through Google's Gemini API, called only from the FastAPI backend.

Built and verified in this phase:

- Detail page with header, placeholder media player, a two-panel layout, transcript search with
  highlighting, click-to-seek transcript segments, and an active-segment highlight during playback.
- Action items you can add, edit, complete and reopen.
- Timestamped chapters that seek the player.
- `POST /api/meetings/{id}/generate-summary`, which asks Gemini for structured JSON, validates it
  with Pydantic, and saves the summary, action items and topics in one transaction.
- A database migration step for existing SQLite files, not reliance on `create_all()`.

**Important limitation:** no Gemini API key was available in this environment, so **live
generation has not been tested**. The SDK call was exercised and reached Google's API, which
rejected the dummy key with `API_KEY_INVALID`. The success path (real model output saved to the
database) is implemented and covered by a mocked-model test, but it has not been run against
Gemini. See section 8.

## 2. Inspection and plan

Before coding I read the existing models (`models/meeting.py`), the schemas, routes, service layer,
session and config, and the Phase 2 frontend API client and meeting components.

Key finding: `meeting_topics` only had a composite key `(meeting_id, topic_id)`. Chapter timing is
meeting-specific, so it could not go on the global `topics` row. The chosen design adds three
nullable columns to the association row, following the existing `meeting_participants.role`
precedent.

Plan (executed in this order): config and dependency → schema and migration → Gemini contract
(Pydantic) → AI service → service and route additions → offline and live checks → frontend API and
types → hooks → components → route → lint, type-check, build → browser verification → docs.

## 3. Files

### Created: backend

| File | Purpose |
| --- | --- |
| `app/services/ai_service.py` | Gemini pipeline: transcript formatting, prompt, SDK call, parsing, reconciliation, persistence |
| `app/schemas/ai.py` | Pydantic contract for Gemini's JSON (`GeneratedMeetingIntelligence` and friends) |
| `app/database/migrations.py` | Additive, idempotent column migrations for existing SQLite databases |
| `scripts/ai_pipeline_check.py` | Offline suite: validation, persistence, duplicate prevention, failure safety (mocked model) |
| `scripts/ai_live_check.py` | Live Gemini check against a temporary database copy (needs a key) |
| `scripts/phase3_smoke_test.py` | Live-server API assertions for the Phase 3 endpoints |

### Modified: backend

| File | Change |
| --- | --- |
| `app/core/config.py` | `gemini_api_key`, `gemini_model` (default `gemini-2.5-flash`), `gemini_timeout_seconds` |
| `requirements.txt` | Added `google-genai==3.9.0` |
| `.env.example` | Documented `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_TIMEOUT_SECONDS` |
| `app/models/meeting.py` | `meeting_topics` gained `description`, `start_seconds`, `end_seconds`; `Summary` gained `generated_by` |
| `app/schemas/meeting.py` | `SummaryOut.generatedBy`; action item create/update; topic and chapter output; generation response |
| `app/services/meeting_service.py` | `list_topics`, `create_action_item`, `update_action_item`, `InvalidInputError` |
| `app/services/__init__.py` | Exports for the new service functions and error |
| `app/api/routes/meetings.py` | Thin routes for the new endpoints |
| `app/main.py` | Runs migrations after `init_db()` and before seeding; handlers for `InvalidInputError` (422) and `AIGenerationError` |
| `scripts/type_contract_check.py` | Summary key list includes `generatedBy` |

### Created: frontend

| File | Purpose |
| --- | --- |
| `src/app/meetings/[id]/page.tsx` | Route; awaits `params` (Next 16 Promise API) |
| `src/hooks/useMeetingDetail.ts` | Loads meeting, transcript, summary, action items and topics in parallel; generation and action-item mutations |
| `src/hooks/useMediaPlayer.ts` | Placeholder playback clock (timer-driven, speed, seek, skip) |
| `src/components/meeting-detail/MeetingDetailPage.tsx` | Loading, error and not-found states around the detail view |
| `src/components/meeting-detail/MeetingDetailContent.tsx` | Layout composition; edit and delete via the existing Phase 2 modals |
| `src/components/meeting-detail/MeetingDetailHeader.tsx` | Title, date, duration, status, participants, Export / Edit / Delete |
| `src/components/meeting-detail/MeetingDetailSkeleton.tsx` | Loading skeleton matching the layout |
| `src/components/meeting-detail/MediaPlayer.tsx` | Play/pause, ±10 s, seek bar, clock, speed selector, placeholder notice |
| `src/components/meeting-detail/TranscriptPanel.tsx` | Search, match count and stepping, active segment, auto-follow |
| `src/components/meeting-detail/TranscriptSegmentRow.tsx` | One speaker turn; click seeks |
| `src/components/meeting-detail/HighlightedText.tsx` | Case-insensitive `<mark>` highlighting (regex-escaped) |
| `src/components/meeting-detail/SummaryPanel.tsx` | Left panel composition: overview, decisions, next steps, tasks, chapters |
| `src/components/meeting-detail/AIStatusCard.tsx` | Generation status, Generate / Regenerate button, readable errors |
| `src/components/meeting-detail/ActionItemsSection.tsx` | Add/edit/complete/reopen orchestration and toasts |
| `src/components/meeting-detail/ActionItemRow.tsx` | Task row: checkbox, assignee, due date, status |
| `src/components/meeting-detail/ActionItemModal.tsx` | Add/edit form (title validation, assignee, due date, status) |
| `src/components/meeting-detail/ChaptersSection.tsx` | Timestamped chapters (seek, active highlight) and plain topic tags |

### Modified: frontend

| File | Change |
| --- | --- |
| `src/types/meeting.ts` | `Summary.generatedBy`; `MeetingTopic`, `TopicListResponse`, action item inputs, `GenerationStats`, `MeetingIntelligence` |
| `src/lib/api.ts` | `generateSummary`, `topics`, `createActionItem`, `updateActionItem` |
| `src/lib/format.ts` | `formatClock` (m:ss / h:mm:ss) and `formatDueDate` (local date parsing) |
| `src/components/meetings/MeetingRow.tsx` | Meeting title now links to `/meetings/[id]` (look unchanged) |

Not modified: sidebar, top bar, global styles, home screen, Phase 2 modals and hooks.

### Documentation

- `README.md`: Phase 3 status, project structure, Gemini setup, generate-summary status codes,
  new endpoints, verification commands, configuration table.
- `PHASE3_REPORT.md` (this file).

## 4. Database changes

No tables were created or dropped, and no data was rewritten.

| Table | Change | Nullable | Notes |
| --- | --- | --- | --- |
| `meeting_topics` | `description TEXT` | yes | Chapter description |
| `meeting_topics` | `start_seconds INTEGER` | yes | Chapter start; NULL = plain topic tag |
| `meeting_topics` | `end_seconds INTEGER` | yes | Chapter end |
| `summaries` | `generated_by VARCHAR(80)` | yes | Gemini model id; NULL for seeded text |

Migration strategy: `app/database/migrations.py` holds an explicit list of additive columns. On each
startup, after `init_db()` and before seeding, it reads `PRAGMA table_info` and runs
`ALTER TABLE ... ADD COLUMN` only for missing columns. It is idempotent and logs each addition.
Verified: the existing `meetly.db` gained all four columns on the first Phase 3 startup, with
row counts unchanged (8 meetings, 192 segments, 8 summaries, 36 action items).

Integrity rules:
- Chapter timing is on the link, so the shared `topics` table is not polluted with per-meeting data.
- Action items are matched by case-insensitive title within a meeting, so regeneration does not
  duplicate them. The `meeting_topics` primary key prevents duplicate topic links.
- Foreign keys and cascades from Phase 2 are unchanged.
- No JSON columns were added.

## 5. API endpoints

| Method | Path | Status codes | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/meetings/{id}/generate-summary` | 200, 404, 413, 422, 502, 503 | Generate or regenerate via Gemini |
| `GET` | `/api/meetings/{id}/topics` | 200, 404 | Topics; chapters first, in time order |
| `POST` | `/api/meetings/{id}/action-items` | 201, 404, 422 | Add an action item |
| `PATCH` | `/api/action-items/{id}` | 200, 404, 422 | Edit fields or change status |

Existing endpoints (`GET /summary`, `GET /action-items`, `GET /transcript`, `GET /api/meetings`,
and the Phase 2 CRUD) are unchanged. `GET /summary` returns the new `generatedBy` field.

Error envelope for all: `{"detail": "..."}`.

Validation rules: action item title 1–255 characters and not blank; description up to 2000;
status must be `open`, `in_progress` or `done`; an assignee must be a participant of that meeting
(otherwise 422); `PATCH` distinguishes an omitted field from an explicit `null`, so `dueDate: null`
clears the date.

### Generate-summary sequence

1. Load the meeting (404 if missing).
2. Load transcript segments ordered by sequence. Empty → 422, before any Gemini call.
3. Format the transcript (413 if over 400,000 characters).
4. Check the key (503 if empty). Build the prompt and call Gemini with a timeout.
5. Parse and validate (502 on malformed or invalid output).
6. Reconcile and persist in one transaction. Any database error rolls back and returns 500.
7. Return the saved summary, the meeting's action items, its topics, and counters.

## 6. Gemini integration

- **SDK:** `google-genai` 3.9.0 (`from google import genai`), the official Google Gen AI Python SDK.
- **Model:** `GEMINI_MODEL`, default `gemini-2.5-flash`. Read at request time, so changing it needs
  only a restart.
- **Request:** `response_mime_type="application/json"` with `temperature=0.2`, a system instruction
  containing the strict rules, and a user prompt with the meeting title, date, planned duration, the
  list of participant names, and the transcript.
- **Transcript format:** one line per turn, `[t=125s 02:05] Speaker: text`. The exact seconds let
  the model copy valid chapter timestamps; the clock form is for readability.
- **Timeout:** `GEMINI_TIMEOUT_SECONDS` (default 90) via `HttpOptions`.
- **Failures:** every SDK exception is logged server-side with its traceback and surfaces to the
  client as a fixed 502 message. The key is never returned in any response.

### Output contract and validation (`app/schemas/ai.py`)

| Field | Rule | If invalid |
| --- | --- | --- |
| `overview` | required, non-empty | whole response rejected (502) |
| `decisions`, `next_steps` | list of strings; null → `[]`; blanks removed | — |
| `action_items[]` | title required, non-blank | that item dropped; others kept |
| `action_items[].assignee` | free text, resolved in the service | unknown name → unassigned |
| `action_items[].due_date` | ISO `YYYY-MM-DD` | unparseable → null (item kept) |
| `topics[]` | name required; normalised to lowercase | that topic dropped |
| `topics[].start/end_seconds` | integers ≥ 0, end > start | that topic dropped |

Also handled: markdown-fenced JSON (stripped), non-object JSON (502), non-JSON text (502).

### Reconciliation (`app/services/ai_service.py`)

- **Assignees** link only on an exact, case-insensitive match to one of the meeting's participants.
  Nothing is invented.
- **Due dates** are only stored if the model supplied a valid ISO date. The prompt instructs it to
  use null unless a date is explicitly stated. The code cannot verify that a date was actually
  spoken; this is a remaining risk (section 8).
- **Chapters** are clamped to the transcript's real end. Chapters starting at or after the end are
  dropped.
- **Action items on regeneration:** an existing task matched by title is updated only where its
  field is blank (description, assignee, due date). User edits and status are never overwritten.
  Nothing is deleted.
- **Topics on regeneration:** topic links are upserted with timing. A link that previously had
  chapter timing but is absent from the new output has its timing cleared, but the tag itself is
  kept.
- **Summary** is updated in place (one per meeting). Decisions and next steps are stored as `- `
  bullet lines, matching the seeded format. `generated_by` records the model.

### Safety

- Generation writes nothing until validation has passed. A Gemini error, malformed output or
  database failure leaves existing summaries, tasks and topics untouched. This is checked by test
  (section 7).
- The key is read from `backend/.env` or the environment and is never serialised. `.env` is
  git-ignored.

## 7. Tests executed and results

All results below come from runs in this session.

| Check | Command | Result |
| --- | --- | --- |
| Offline AI pipeline (mocked model) | `scripts\ai_pipeline_check.py` | **36 passed, 0 failed** |
| Phase 2 API smoke (regression) | `scripts\smoke_test.py` | **60 passed, 0 failed** |
| Phase 3 API smoke | `scripts\phase3_smoke_test.py` | **23 passed, 0 failed** |
| Seed sanity | `scripts\seed_check.py` | all checks passed |
| Live JSON vs TS types | `scripts\type_contract_check.py` | matches the API (exit 0) |
| Live Gemini | `scripts\ai_live_check.py` | **SKIPPED** — no `GEMINI_API_KEY` |
| Frontend type-check | `npx tsc --noEmit` | exit 0 |
| Frontend lint | `npm run lint` | exit 0 |
| Frontend production build | `npm run build` | exit 0; `/meetings/[id]` built as partial prerender |
| Route responses | `curl`-style GETs on `:3000` | `/meetings`, `/meetings/<id>`, `/meetings/bogus-id`, `/` all 200 |
| Browser: detail page render | in-app browser | loads with the seeded data; no console errors |
| Browser: seek | click transcript row | slider and clock at 1:00; that row marked active |
| Browser: search | type words in the search box | "1 of 1" with the match highlighted; a word absent from the transcript shows "No matches" |
| Browser: playback | Play at 2x for 3 s | playhead advanced from 1:00 to about 1:06; pause button shown |
| Browser: AI error state | Regenerate with no key | readable alert "Gemini API key is not configured…"; error toast; seeded summary still shown |
| Browser: complete and reopen | checkbox toggle | "Marked as completed" / "Task reopened"; API status changes `done` ⇄ `open` |
| Browser: add action item | modal with assignee | created with assignee and status open |
| Browser: Meetings Library | `/meetings` | 6 rows (page size); title links navigate to the detail page; no console errors |
| API error paths | curl | 404 unknown meeting; 422 empty transcript; 503 missing key (all as expected) |
| Action item API | curl | create, complete, reopen, edit, clear due date; 422 non-participant assignee; 422 bad status; 422 blank title; 404 unknown item |
| Migration on existing DB | startup against `meetly.db` | 4 columns added; counts unchanged |
| Cascade and seed (Phase 2) | smoke test | still passes |

What the offline pipeline suite covers (mocked model output, temporary database):
- JSON parsing, fenced JSON, non-JSON, non-object, missing or empty overview.
- Per-item dropping of bad action items and chapters, null lists, unparseable dates.
- Transcript timestamp formatting.
- Persistence: summary saved and updated in place (count stays 8); new tasks added; seeded task
  matched by case-insensitive title and not duplicated; unknown assignee left null; ghost chapter
  outside the transcript dropped; over-long chapter clamped; chronological order.
- Regeneration: zero new tasks, zero new topics, identical row counts.
- A chapter removed from later output loses its timing but keeps the tag.
- A simulated Gemini outage and malformed output both leave row counts unchanged.
- Unknown meeting raises `NotFoundError`.

Not verified: the loading state of the Generate button was not observed in the browser, since the
missing-key path responds immediately. It is implemented (`loading` prop, `generating` guard,
disabled while in flight) but was not seen running.

## 8. Limitations and remaining risks

1. **Live Gemini not tested.** No valid key was available. The SDK call was exercised and reached
   Google's API, which returned `API_KEY_INVALID`. The success path has not run against a real
   model. To verify, set `GEMINI_API_KEY` and run `scripts\ai_live_check.py`.
2. **Model accuracy is unverified.** Prompt rules (no invented facts, decisions only from explicit
   agreement, assignees from participants) are instructions, not guarantees. Code guards cover
   structure, names and timestamps, but not whether a stated decision or deadline is genuinely in
   the transcript.
3. **Due dates cannot be checked against the transcript.** A date the model invents but formats
   validly would be stored.
4. **Title-based deduplication.** If the model rephrases a task title on regeneration, a new task is
   created and the old one is kept (nothing is deleted). Stale AI tasks are never removed.
5. **Seeded meetings have no chapter timing.** Their topics are plain tags until the first
   successful generation. The chapters panel shows its empty state until then.
6. **The media player is simulated.** No audio exists, so playback is a timer. Seeking, the
   active-segment highlight and chapter navigation all use stored timestamps, but they are not
   tested against real audio.
7. **Export is a placeholder** that shows a notice.
8. **Concurrency.** Two simultaneous generations for the same meeting are not serialised on the
   server. The UI prevents double-submits, but a second client could race the first.
9. **Long transcripts** above 400,000 characters are rejected (413) rather than chunked.
10. **Route configuration.** `/meetings/[id]` uses `export const instant = false`, which the Next
    docs describe as allowing the route to block navigation. The page is a server component that
    awaits `params`; the detail UI loads data in the browser.
11. **Test artifacts in the demo database.** Phase 2 and Phase 3 smoke tests create and delete
    meetings, but their participants and topics persist. Current counts are 15 participants (12
    seeded) and 31 topics. Browser testing added one action item, which was removed with a
    targeted SQL delete, so the seeded 36 are back.
12. **Authentication** is still absent; a single default owner owns every meeting.

## 9. Environment setup

```ini
# backend/.env  (git-ignored; never commit a real key)
GEMINI_API_KEY=your-key-here
GEMINI_MODEL=gemini-2.5-flash
GEMINI_TIMEOUT_SECONDS=90
```

1. Get a key from <https://aistudio.google.com/apikey>.
2. Put it in `backend/.env` (or set the environment variable).
3. Restart the backend.

Without a key the app runs normally: seeded summaries display, and only the generate button reports
that the key is not configured.

Run commands:

```powershell
# backend (port 8000)
cd backend
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --port 8000

# frontend (port 3000)
cd frontend
npm run build
npm start
```

## 10. Next steps

- Run `scripts\ai_live_check.py` with a real key and review the generated output for accuracy.
- Consider a server-side lock per meeting to serialise regeneration.
- Add a chunked path for very long transcripts.
- Build the export feature and real audio playback in a later phase.
