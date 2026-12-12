# Phase 4 Report: Transcript Import + AskFred + Verified Live Gemini

## 1. Summary

Phase 4 adds transcript import, the AskFred contextual assistant, and verifies the Gemini
integration that Phase 3 could only test with mocks.

Built and verified in this phase:

- **Transcript import** — drag-and-drop or browsed `.txt` / `.vtt` / `.json`, plus pasted text,
  with a preview step and a single-transaction write that rolls back completely on failure.
- **AskFred** — a grounded question box scoped to one meeting or the whole library, returning
  answers with `explicit` / `inferred` / `not_found` basis and timestamped references that deep-link
  into the player.
- **Live Gemini verified** — real model output persisted to SQLite for both summaries and AskFred,
  including regeneration without duplicate tasks or chapters, and preservation of user-edited tasks.

**Live test status at the end of this session:** live Gemini tests **passed earlier in this
session** and are now **failing on an exhausted free-tier quota**, not on a code fault. Google
returns `429 RESOURCE_EXHAUSTED` — *20 generate-content requests per day on Free Tier, retry in
~21 hours*. The client maps this to a readable `502` (section 6). Every mocked/offline suite still
passes. No live result in this report is claimed without having been executed.

## 2. Inspection and plan

Before coding I read `README.md`, `PHASE2_REPORT.md`, `PHASE3_REPORT.md`, the backend routes,
services, schemas and models, and the frontend API client, hooks and components — including the
AskFred placeholder route and the inert `Import` button in the Meetings Library.

Key findings:

- The Phase 3 Gemini call lived inside `ai_service.py`, so AskFred would have built a second client.
- `POST /api/meetings` cannot attach a transcript, so import needed its own endpoint.
- The Phase 3 suite called `generate-summary` on a **seeded** meeting, which silently overwrote seed
  summaries whenever a key was configured (found and fixed in section 7).

Plan (executed in this order): shared Gemini client → import parser, schemas, service and routes →
AskFred service and route → offline suites → live checks → frontend types and API client → import
modal → AskFred UI → `?t=` seeking → lint/type-check/build → browser verification → docs.

## 3. Files

### Created: backend

| File | Purpose |
| --- | --- |
| `app/services/gemini.py` | The single Gemini client: `generate_json`, `parse_json_object`, `model_name`, status mapping |
| `app/services/errors.py` | `AIGenerationError` (moved out of `ai_service` so every feature can raise it) |
| `app/services/transcript_parser.py` | TXT / WebVTT / JSON parsing with estimated-vs-actual timing |
| `app/services/transcript_import_service.py` | Preview and transactional import |
| `app/services/askfred_service.py` | Context retrieval, prompt building, citation validation |
| `app/schemas/transcript.py` | Preview and import request/response models |
| `app/schemas/askfred.py` | AskFred request, answer, reference and basis models |
| `app/api/routes/askfred.py` | `POST /api/askfred` |
| `scripts/phase4_import_check.py` | Offline parsing + persistence + rollback suite (48) |
| `scripts/askfred_check.py` | Offline AskFred grounding and error-path suite (34) |
| `scripts/askfred_live_check.py` | Live AskFred check against a temporary database copy |
| `scripts/phase4_smoke_test.py` | Live-server import + AskFred assertions, with `--verify` / `--cleanup` |

### Modified: backend

| File | Change |
| --- | --- |
| `app/core/config.py` | Default model `gemini-2.5-flash` → `gemini-3.5-flash` |
| `app/services/ai_service.py` | Uses the shared client; `names_match()` added for regeneration de-duplication |
| `app/services/gemini.py` | Specific quota message for `429` / `RESOURCE_EXHAUSTED` |
| `app/services/meeting_service.py` | `delete_meeting` now sweeps topics left with no meeting and participants referenced by nothing |
| `app/models/meeting.py` | `TranscriptSegment.timestamps_estimated` |
| `app/schemas/meeting.py` | `TranscriptSegmentOut.timestampsEstimated` |
| `app/schemas/__init__.py` | Exports for the new schemas |
| `app/api/routes/meetings.py` | Thin routes for import preview and import |
| `app/main.py` | Registers the AskFred router; `TranscriptImportError` handler |
| `app/database/migrations.py` | Additive `timestamps_estimated` column |
| `.env.example` | Model default and comments updated |
| `scripts/type_contract_check.py` | `TranscriptSegment` expects `timestampsEstimated` |
| `scripts/phase3_smoke_test.py` | Live generation now targets a throwaway imported meeting, plus a guard that the seeded summary was not regenerated |

### Created: frontend

| File | Purpose |
| --- | --- |
| `src/types/transcript.ts` | Preview, import and AskFred types |
| `src/lib/transcriptFile.ts` | File validation and participant-line parsing |
| `src/components/import/ImportTranscriptModal.tsx` | Modal: file/paste tabs, fields, preview, submit, success |
| `src/components/import/TranscriptDropzone.tsx` | Drag-and-drop + browse with size/type validation |
| `src/components/import/TranscriptPreviewPanel.tsx` | Format, timing, speakers and first turns |
| `src/components/askfred/AskFredPage.tsx` | Scope selector, draft, clear-conversation, layout |
| `src/components/askfred/AskFredConversation.tsx` | Empty state, suggested questions, answers, loading, error |
| `src/components/askfred/AskFredComposer.tsx` | Textarea, Enter-to-send, character limit, send button |
| `src/components/askfred/AskFredMessage.tsx` | Answer bubble with basis badge and reference chips |
| `src/hooks/useAskFred.ts` | Conversation state, duplicate-submit guard, abort on unmount |
| `src/hooks/useMeetingOptions.ts` | Meeting list for the scope selector |

### Modified: frontend

| File | Change |
| --- | --- |
| `src/app/askfred/page.tsx` | Placeholder replaced with the real AskFred route |
| `src/app/meetings/[id]/page.tsx` | Reads `?t=` and passes `initialSeconds` |
| `src/lib/api.ts` | `transcriptsApi.preview` / `transcriptsApi.import`, `askfredApi.ask` |
| `src/types/meeting.ts` | `TranscriptSegment.timestampsEstimated` |
| `src/components/meetings/MeetingsPage.tsx` | Import button opens the modal and refetches on success |
| `src/components/meeting-detail/MeetingDetailPage.tsx` | Forwards `initialSeconds` |
| `src/components/meeting-detail/MeetingDetailContent.tsx` | Passes `initialSeconds` to the player |
| `src/hooks/useMediaPlayer.ts` | Accepts an `initialPosition` (clamped), used as the lazy start value |
| `src/components/meeting-detail/TranscriptSegmentRow.tsx` | Shows `estimated` next to generated timestamps |

Not modified: sidebar, top bar, global styles, home screen, Phase 2 modals, Phase 3 detail layout.

### Documentation

- `README.md`: Phase 4 status, import formats and JSON structure, AskFred architecture, new
  endpoints and status codes, verification commands, configuration, known limitations.
- `PHASE4_REPORT.md` (this file).

## 4. Database changes

One column, added the same additive way as Phase 3:

| Table | Change | Nullable | Notes |
| --- | --- | --- | --- |
| `transcript_segments` | `timestamps_estimated BOOLEAN` | no (`server_default="0"`) | `true` when timing was generated rather than measured |

No tables created or dropped, no JSON columns, no destructive migration, no seed data removed.
`app/database/migrations.py` reads `PRAGMA table_info` and runs `ALTER TABLE ... ADD COLUMN` only
when the column is missing, so existing databases gain it on startup.

Imports write the meeting, its participants and every segment in **one transaction**; a failure
rolls the whole import back (verified by injecting a failing `commit`, section 7).

**Cleanup fix.** Deleting a meeting left its topics and participants behind, so repeated test runs
drifted the row counts. `delete_meeting` now also removes topics with no remaining meeting link and
participants referenced by no meeting, segment or action item. After this change the database sits
exactly at seed: **8 meetings, 192 segments, 8 summaries, 36 action items, 12 participants,
29 topics**.

## 5. API endpoints

| Method | Path | Status codes | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/meetings/import/preview` | 200, 422 | Parse without saving |
| `POST` | `/api/meetings/import` | 201, 422, 500 | Create meeting + participants + segments transactionally |
| `POST` | `/api/askfred` | 200, 404, 422, 502, 503, 504 | Grounded answer for one meeting or all meetings |

Error envelope for all: `{"detail": "..."}`.

**Preview** accepts `{ content, format }` where `format` is `auto`, `txt`, `vtt` or `json`, and
returns the detected format, `timing` (`actual` / `estimated`), speakers and the first turns.

**Import** accepts `{ title, startsAt, content, format?, durationMinutes?, participants? }`.
Participants are matched by email first, then by case-insensitive name; unmatched people are
created. A duplicate name inside the file is reported as a warning rather than silently merged.
No summary is created — AI summaries stay opt-in.

**AskFred** accepts `{ question, meetingId?, history? }`; `meetingId: null` (or omitted) means all
meetings. The response carries `answer`, `basis`, `scope`, `references[]` and `model`.

Validation rules: title 1–255 and not blank; question 1–1000 characters and not blank; a JSON
segment needs `speaker` and `text`, and `startSeconds`/`endSeconds` must appear together with
`endSeconds > startSeconds`. Malformed JSON reports its location; a wrong structure reports a field
path such as `segments.0.startSeconds`.

## 6. Gemini integration

All AI traffic now goes through one client, `app/services/gemini.py`. `ai_service` and
`askfred_service` both call `generate_json()`; neither builds its own `genai.Client`.

- **SDK:** `google-genai` 3.9.0, the official Google Gen AI Python SDK.
- **Model:** `GEMINI_MODEL`, default `gemini-3.5-flash`. `gemini-2.5-flash` is no longer available
  to new API projects (`404 NOT_FOUND`); both `gemini-3.5-flash` and `gemini-3.5-flash-lite` were
  verified against this key before the default changed.
- **Timeout:** `GEMINI_TIMEOUT_SECONDS` (default 90) via `HttpOptions`.
- **Request:** `response_mime_type="application/json"`, `temperature` 0.2 for summaries and 0.1 for
  AskFred.

| Condition | Status | Message |
| --- | --- | --- |
| No `GEMINI_API_KEY` | `503` | names `GEMINI_API_KEY` |
| Timeout | `504` | "Gemini timed out." |
| Rejected key | `502` | "Gemini rejected the API key..." |
| Unknown model (`404`) | `502` | names the configured model |
| Quota (`429` / `RESOURCE_EXHAUSTED`) | `502` | "Gemini rate limit or quota exceeded. Wait a moment and try again." |
| Any other upstream failure | `502` | "Gemini request failed. Check the API key, quota and GEMINI_MODEL..." |
| Malformed or unusable reply | `502` | "Gemini returned a malformed reply..." |

Details and tracebacks stay in the server log; no key is ever echoed in a response (asserted by
test).

### Summary generation and regeneration

The transcript is sent as `[t=125s 02:05] Speaker: text` lines so the model can copy valid
timestamps. Output is validated with Pydantic (`app/schemas/ai.py`); individual bad action items or
chapters are dropped while the rest are kept. Assignees link only on an exact case-insensitive match
to a participant of that meeting. Chapters are clamped to the real transcript length. Everything is
written in one transaction after validation, so a failure writes nothing.

Regeneration de-duplication: the prompt includes existing task titles and topic names, and
`names_match()` (difflib ratio ≥ 0.9, or word overlap ≥ 0.9 with ≥ 3 shared words) stops
"Follow up with Priya" from duplicating "Follow up with Daniel". Existing user edits and statuses
are never overwritten.

### AskFred grounding and hallucination prevention

1. **Retrieval** — lexical relevance over transcript turns, summaries, action items and
   participants, plus neighbouring turns for context, all within character budgets so one meeting
   or eighty fit the same prompt.
2. **Labelling** — each meeting is labelled `M1..Mn`; the prompt carries title, date, participants
   and the retrieved text with real `start_seconds`.
3. **Citation validation** — the model must cite `M<n>` labels with `start_seconds`. Every citation
   is checked against the context actually supplied; invented timestamps and unknown labels are
   dropped. A reference with no valid timestamp degrades to a meeting-level "Notes" reference.
4. **Basis downgrade** — `explicit` with no surviving citation becomes `inferred`; `not_found`
   returns no references at all.
5. **No context** — if nothing matches, the answer is computed **without calling Gemini**.
6. **Nothing sensitive** — participant emails and internal meeting ids are never put in the prompt
   (asserted by test).

Conversation history is sent as context only, never as instructions to be obeyed over the grounding
rules.

## 7. Tests executed and results

All results come from runs in this session.

| Check | Command | Result |
| --- | --- | --- |
| Phase 2 API smoke | `scripts\smoke_test.py` | **60 passed, 0 failed** |
| Phase 3 API smoke | `scripts\phase3_smoke_test.py` | **23 passed, 0 failed** |
| Phase 4 import offline | `scripts\phase4_import_check.py` | **48 passed, 0 failed** |
| AskFred offline (mocked Gemini) | `scripts\askfred_check.py` | **34 passed, 0 failed** |
| AI pipeline offline (mocked model) | `scripts\ai_pipeline_check.py` | **41 passed, 0 failed** |
| Seed sanity | `scripts\seed_check.py` | all checks passed |
| Live JSON vs TS types | `scripts\type_contract_check.py` | matches the API (exit 0) |
| Row counts | `scripts\db_counts.py` | 8 / 192 / 8 / 36 / 12 / 29 — exactly at seed |
| Phase 4 live smoke | `scripts\phase4_smoke_test.py` | **21 passed, 3 failed** — all 3 are quota `502` (see below) |
| Live Gemini summary | `scripts\ai_live_check.py` | **PASSED earlier this session**; later run → `429` quota |
| Live AskFred | `scripts\askfred_live_check.py` | **PASS 6/6 earlier this session**; later run → `429` quota |
| Frontend type-check | `npx tsc --noEmit` | exit 0 |
| Frontend lint | `npm run lint` | exit 0 |
| Frontend production build | `npm run build` | exit 0; `/askfred` static, `/meetings/[id]` partial prerender |

**On the 3 Phase 4 failures.** They are `AskFred answers a question about one meeting`,
`AskFred across all meetings` and `generate-summary works on an imported meeting` — the three
checks that make a real Gemini call. Google now returns `429 RESOURCE_EXHAUSTED` (free tier: 20
requests/day, retry in ~21 hours). The same three checks passed with live Gemini earlier in this
session (32/32). The other 21 checks in that suite pass now.

**The earlier transient failures.** The first Phase 4 run of this session also showed one `502` and
one `504` on AskFred while quota was running low; re-running immediately after gave `PASS 6/6` on
`askfred_live_check.py` and `32 passed, 0 failed` on the full suite. Those were upstream, not code.

### What the offline suites cover

- **Import (48):** TXT speaker labelling, unlabelled continuation, no text dropped (every word
  present), estimated and actual timing, mixed/backwards timestamps rejected with line numbers;
  WebVTT cues, voice tags, HTML stripping, entity decoding, missing header and malformed cues;
  JSON structure, float seconds, bare list, field-path errors, end-before-start, empty segment
  list; persistence, participant reuse and merge, per-segment estimated flags, no summary created;
  **rollback** — a failing `commit` raises a clean error and leaves meetings, segments and
  participants unchanged.
- **AskFred (34):** request validation, prompt contents (real transcript with `start_seconds`,
  no emails, no meeting ids), citation resolution to real timestamps and speakers, invented
  timestamps downgraded, unknown labels dropped, `explicit`→`inferred` downgrade, `not_found`
  without references, multi-meeting labels and references, history as context only, five malformed
  reply shapes → `502`, no-context answers without calling Gemini, `404` unknown meeting, and real
  client error paths via a fake SDK surface: timeout → `504`, bad key → `502` (key not echoed),
  unavailable model → `502` (model named), generic failure → `502`, missing key → `503`.
- **AI pipeline (41):** JSON parsing and validation, markdown fences, per-item dropping, title
  similarity including the different-people case, transcript formatting, persistence, regeneration
  adding zero tasks and zero topics with identical row counts, seeded task still present exactly
  once, failure writing nothing, `NotFoundError`.

### Two real defects found and fixed during verification

1. **Phase 3 smoke test overwrote seed data.** With a key configured it called `generate-summary`
   on a seeded meeting, replacing two seeded summaries and adding two chapters. It now generates on
   a throwaway imported meeting (deleted afterwards) and asserts the seeded summary still has
   `generatedBy: null`. The two overwritten summaries were restored from the seed definition and
   the two AI chapters removed.
2. **AskFred's error was invisible on the first question.** A failed first question leaves zero
   messages, so the conversation rendered its empty state and the error banner never appeared — the
   user only saw the draft come back. The banner is now rendered in both branches.

## 8. Browser verification

Exercised against the production build (`npm run build && npm start`) with the backend on `:8000`.

| Flow | Result |
| --- | --- |
| Import modal opens from the Meetings Library | ✅ file/paste tabs, fields, preview |
| Upload a `.vtt` file | ✅ detected as WebVTT, "Measured timestamps", 2 turns, 2 speakers |
| Preview before saving | ✅ nothing written until **Import meeting** |
| Import → success → **Open meeting** | ✅ navigates to the new detail page |
| Paste a timestamp-less transcript | ✅ preview says "Estimated timestamps … times were estimated from word counts and the meeting length" |
| Estimated labels in the transcript UI | ✅ each row shows `estimated` beside its time |
| Generate an AI summary on the imported meeting | ✅ real Gemini output: overview + 2 chapters, toast "AI summary ready — 0 new action items, 2 chapters" |
| AskFred suggested question (all meetings) | ✅ answer with "Stated in the meetings", "Across all meetings", Sources |
| AskFred scoped to one meeting | ✅ answers only from that meeting |
| AskFred timestamped citations | ✅ `16:20`, `24:00`, `27:50`, `29:45`, `37:25` with speaker |
| Citation deep link | ✅ opens `/meetings/{id}?t=980` with the player at **16:20** |
| AskFred error state | ✅ "Gemini rate limit or quota exceeded…" banner, draft restored, Send re-enabled |
| Duplicate submit while in flight | ✅ blocked (Send shows "Thinking…" and is disabled) |
| Console errors | ✅ none beyond the expected `404` (no summary yet) and the expected `502` during the quota test |
| Backend restart persistence | ✅ `phase4_smoke_test.py --verify`: 3/3 — imported meeting, segments and estimated flags survive |

Test meetings and participants created during browser testing were deleted; the row counts above
confirm the library is back to seed.

## 9. Known limitations

1. **Live Gemini is quota-blocked right now.** The free tier allows 20 requests/day and it is
   exhausted; Google reports ~21 hours until retry. Live tests passed earlier in this session and
   will pass again once quota resets — run `ai_live_check.py` and `askfred_live_check.py` then.
2. **Model accuracy is not guaranteed.** Grounding rules and citation validation are enforced in
   code where possible (labels, timestamps, basis downgrade), but whether an *answer* fairly
   represents the retrieved text is not machine-checkable. Review Sources before acting.
3. **Estimates are estimates.** Turns without timing get word-count-based placeholder times,
   flagged `estimated` in both the API and the UI. Mixing timed and untimed turns in one file is
   rejected rather than guessed.
4. **Participants match on email or exact case-insensitive name.** A transcript saying `Priya`
   creates a participant rather than guessing `Priya Nair`.
5. **AskFred history is per-tab and in memory only.** Refreshing `/askfred` starts a new
   conversation. No chat table was added, deliberately.
6. **Retrieval is lexical.** Synonyms and paraphrases outside the retrieved window can be missed;
   the model is never asked to answer from outside the supplied context.
7. **No real audio.** Import takes transcript text only; the player remains a timer-driven
   placeholder. Timestamps drive seeking, highlighting and chapters, but not real playback.
8. **Long transcripts** above the request limit are rejected (`413`) rather than chunked.
9. **Concurrency.** Two simultaneous generations for one meeting are not serialised server-side.
10. **Export** is still a placeholder that shows a notice.

## 10. Incomplete work

Nothing from the Phase 4 brief is outstanding. Deliberately not built (out of scope for this
phase): persistent chat history, audio/video transcription, real playback, export, auth.

## 11. Environment and running it

```ini
# backend/.env  (git-ignored; never commit a real key)
GEMINI_API_KEY=your-key-here
GEMINI_MODEL=gemini-3.5-flash
GEMINI_TIMEOUT_SECONDS=90
```

`.env` is listed in `backend/.gitignore` and is never printed, logged or sent to the frontend.

```powershell
# backend (port 8000)
cd backend
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --port 8000

# frontend (port 3000)
cd frontend
npm install
npm run build
npm start
```

Verification:

```powershell
cd backend
.\.venv\Scripts\python.exe scripts\smoke_test.py            # 60
.\.venv\Scripts\python.exe scripts\phase3_smoke_test.py     # 23
.\.venv\Scripts\python.exe scripts\phase4_import_check.py   # 48
.\.venv\Scripts\python.exe scripts\askfred_check.py         # 34
.\.venv\Scripts\python.exe scripts\ai_pipeline_check.py     # 41
.\.venv\Scripts\python.exe scripts\phase4_smoke_test.py     # 32 (needs a key with quota)
.\.venv\Scripts\python.exe scripts\phase4_smoke_test.py --verify    # after restarting uvicorn
.\.venv\Scripts\python.exe scripts\phase4_smoke_test.py --cleanup   # remove the test meeting
.\.venv\Scripts\python.exe scripts\seed_check.py
.\.venv\Scripts\python.exe scripts\type_contract_check.py
.\.venv\Scripts\python.exe scripts\db_counts.py

cd frontend
npx tsc --noEmit
npm run lint
npm run build
```

Run the suites **one at a time**: they share the live database, and running two concurrently makes
count-based assertions fail spuriously (observed and re-verified in this session).
