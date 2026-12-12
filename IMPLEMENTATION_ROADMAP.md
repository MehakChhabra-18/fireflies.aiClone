# Implementation Roadmap

This roadmap is intentionally conservative. The core assignment is already functional and verified.
The remaining work should reduce submission risk, not expand the product surface.

## Guiding rules

1. Do not rebuild existing modules.
2. Do not add real speech-to-text, meeting bots, OAuth, voice agents or enterprise collaboration.
3. Prefer configuration/deployment and small compliance fixes over new systems.
4. Add a feature only if it has a requirement, a clear demo, and a regression test.
5. Keep core data in SQLite. Browser-local features must remain clearly optional extras.

## Phase 0 — Protect the current baseline

Before any implementation:

- Re-run the 14 backend suites and frontend checks after every major change.
- Keep `phase4_smoke_test.py` cleanup in the workflow.
- Confirm no local browser data is presented as server-persisted data.
- Keep tests, demo assets, `.env`, `meetly.db` and `storage/audio` out of the same accidental state.

Baseline already verified in this audit:

- 60 + 24 + 58 + 35 + 32 + 22 + 48 + 48 + 34 + 41 + 67 checks passed across the suites.
- Type contract and seed checks passed.
- `tsc`, ESLint and production build passed.
- Live Gemini remains the only external failure.

## P0 — Submission-critical

### P0.1 Deploy the application

**Why:** A hosted working link is an explicit deliverable. Without it the submission is incomplete.

**Requirement satisfied:** “Deploy your application” and “Submit both the GitHub repository link and
the deployed application link.”

**Recommended target:** Render or Railway for FastAPI with a persistent disk, and Vercel for Next.js.
A single VM or Docker host is also acceptable.

**Backend changes/config:**

- `DATABASE_URL` pointing at a persistent SQLite file (or a managed Postgres migration if desired,
  but that is a larger change).
- `AUDIO_STORAGE_DIR` on a persistent volume.
- `ALLOWED_ORIGINS` set to the deployed frontend origin.
- `GEMINI_API_KEY` stored as a deployment secret.
- Start `uvicorn` behind the host process manager.
- Ensure `meetly.db` and `storage/audio` are not baked into the image; initialize/seed on first boot.

**Frontend changes/config:**

- `NEXT_PUBLIC_API_URL` pointing at the deployed API.
- Rebuild after setting it.
- Verify `/`, `/meetings`, `/meetings/[id]`, `/askfred`, `/notebook`, `/search`, `/settings`.
- Verify a reload keeps SQLite data and uploaded audio.

**Database changes:** None if SQLite + persistent disk is used.

**Complexity:** Medium.

**Dependencies:** Hosting accounts, domain/URL, persistent disk, secrets.

**Testing:**

- `/api/health` 200.
- Create/edit/delete a meeting.
- Upload a short WAV.
- Stream a byte range (`Range: bytes=0-99` → 206).
- Open a real AMI demo, play audio, seek from transcript.
- Store a Notebook note and reload.
- Run one AI path if quota is available.
- Confirm no filesystem paths or secrets appear in responses.

**Output:** Deployment URL in README and `FINAL_COMPLETION_REPORT.md`.

### P0.2 Make the AI demo path deterministic or verify live Gemini

**Why:** Seeded summaries render, but “Generate summary” and AskFred currently return 502 when the
free Gemini quota is exhausted. Evaluation may click those actions.

**Requirement satisfied:** AI summary section (seeded/mocked/LLM accepted); AskFred bonus.

**Preferred option A — funded key:**

- Use a key/project with quota.
- Run `ai_live_check.py`, `askfred_live_check.py`, `phase4_smoke_test.py`.
- Record the live results in the final report.

**Fallback option B — local deterministic demo mode:**

- Add a service-level fallback only when Gemini is unavailable/not configured.
- Generate a clearly labelled **extractive** summary from existing transcript segments:
  - overview from first/last turns,
  - key topics from top lexical terms,
  - decisions from sentences containing decision language,
  - action items from imperative/assigned sentences.
- Add a visible badge such as “Local extractive demo · AI unavailable”.
- Do not pretend it is Gemini output.
- Persist the fallback through the existing summary/action-item services.
- Keep the same transactional, duplicate-safe regeneration semantics.

**Files likely affected:** `backend/app/services/ai_service.py`, `gemini.py`, `schemas/ai.py`,
meeting detail UI labels, `ai_pipeline_check.py`/new fallback tests, README.

**Database changes:** None.

**Complexity:** Medium for fallback; low for live verification.

**Testing:** Offline fallback test with a missing/invalid key; live test when quota is available;
confirm manual action-item edits remain preserved.

### P0.3 Final submission audit

- Re-run all backend/frontend checks.
- Verify the hosted link on a clean browser profile.
- Re-check README setup against a fresh clone.
- Confirm GitHub is public and the deployed URL is present.
- Update `FINAL_COMPLETION_REPORT.md` with actual deployed and live-AI status.

## P1 — High-value compliance/polish

### P1.1 Profile/settings placeholder in the top bar

**Why:** The assignment explicitly asks for a navbar with profile/settings placeholders. Settings
exists; the profile surface is absent from the current top bar.

**Requirement:** Core feature 1 and “Fireflies Experience”.

**Files:** `frontend/src/components/layout/TopBar.tsx`, maybe `constants.ts`, `Avatar`,
`Dropdown`.

**Changes:** Add an avatar/menu with:
- Profile/account placeholder explaining single-user mode.
- Settings link.
- Sign-out placeholder that explains authentication is out of scope.

**Backend/DB:** None.

**Complexity:** Low.

**Testing:** Browser open/close, settings navigation, keyboard/Escape, no layout regression on the
existing topbar.

### P1.2 Decide and align public branding

**Why:** The code/UI says “Fireflies.ai Clone”, while the project brief now calls the app “Meetly”.
Submission evaluators should not see an identity mismatch.

**Decision:** Choose either:
- **Meetly** as the product name, with a line in the README that it is Fireflies-inspired; or
- **Fireflies.ai Clone** as the assignment-safe name.

**Files:** `README.md`, app metadata, sidebar/topbar wordmark, package names, reports, API title,
seed/demo text, repo description.

**Complexity:** Low-medium (mostly text), but high visibility.

**Testing:** Search for both names; ensure no accidental “meetly” internal DB path is exposed in UI.

### P1.3 Upload experience polish

**Why:** The latest reference screenshot shows a drop zone, `Browse Files`, supported-format link,
language selector and an uploading dialog with progress/ETA. Current Meetly uses a button that opens
the transcript import/upload modal.

**Requirement:** Not explicitly required; improves Fireflies similarity and recording workflow.

**Files:** `frontend/src/components/notebook/UploadsPage.tsx`,
`frontend/src/components/import/ImportTranscriptModal.tsx`, `frontend/src/lib/api.ts`,
`backend/app/api/routes/meetings.py`, `backend/app/services/audio_service.py`.

**Frontend changes:**
- Dotted drag/drop zone with upload icon and `Browse Files`.
- Supported-format line.
- Queue/dialog with file name/size/status.
- Language selector only if the backend supports language metadata; otherwise do not pretend.
- Progress bar/ETA only for real browser upload progress; use `XMLHttpRequest` upload events or a
  fetch/stream approach. Do not fake a timer.
- Cancel upload if the request can be aborted.

**Backend changes:**
- The existing `/api/meetings/upload` accepts MP3/WAV + optional transcript. Preserve it.
- If video support is approved, add MP4/WEBM sniffing and a video content type; otherwise keep the
  UI label honest (“audio recordings”).
- No database change unless language is added to meetings.

**Complexity:** Medium.

**Dependencies:** Decide audio-only vs video before changing the UI.

**Testing:** Drag/drop, browse, cancel, oversize 413, bad type 422, success -> meeting detail, reload
persistence, cleanup.

**Recommendation:** Only do this after P0 deployment and AI risk are closed. A polished modal is
already enough for the assignment.

### P1.4 Transcript editing (conditional)

**Why:** Fireflies supports transcript correction; “CRUD for meetings and their contents” may be read
strictly. The concrete assignment bullets do not explicitly require transcript editing.

**Requirement:** Potential P1/P2 depending on interpretation.

**Files:** `backend/app/api/routes/meetings.py` or a transcript route,
`backend/app/services/meeting_service.py`, `backend/app/schemas/transcript.py`,
`frontend/src/components/meeting-detail/TranscriptPanel.tsx`, `TranscriptSegmentRow.tsx`, API client.

**Backend changes:**
- `PATCH /api/transcript-segments/{id}` with text/speaker validation.
- Ownership checks, transcript ordering unchanged, updated_at.
- Do not allow arbitrary timestamp changes unless explicitly designed.

**Frontend changes:**
- Edit icon per turn; save/cancel; optimistic rollback or refetch.
- Preserve annotations and search state.

**Database changes:** None.

**Complexity:** Medium.

**Testing:** Edit text, edit speaker, validation, persistence after reload, search finds new text,
annotations survive, audit no duplicate rows.

**Recommendation:** Implement only if the reviewer explicitly expects transcript content editing.

## P2 — Optional bonus only

### P2.1 Soundbites/clips

- Extract an audio clip for a selected transcript range.
- Store clip metadata (`meeting_id`, start/end, title, user) and serve a generated clip or a
  client-side media fragment.
- Add a soundbite list/player and shareable download.
- Complexity: Medium-high; requires FFmpeg or browser-side clipping.
- Recommendation: skip unless there is spare time after P0/P1.

### P2.2 Summary templates/custom sections

- Add template/section fields and a prompt builder.
- Add template picker and regenerate flow.
- Complexity: Medium; AI-dependent.
- Recommendation: out of scope for the assignment.

### P2.3 Persist channels/tasks/chats in SQLite

- Add `channels`, `channel_meetings`, maybe `chat_sessions`/`chat_messages` tables.
- API + UI moves from localStorage.
- Complexity: Medium-high; not required.
- Recommendation: punish/reward ratio is poor for this assignment.

### P2.4 Bulk meeting actions

- Multi-select, bulk move/delete.
- Complexity: Low-medium; channels are currently local, so bulk move has limited meaning.
- Recommendation: skip.

## P3 — Do not build

- Real speech-to-text / ASR.
- Real meeting-bot joining, desktop/mobile capture.
- Voice Agents, FredBots, AI Skills catalogue.
- OAuth integrations, CRM/ATS/task sync.
- Global AskFred web search/connectors/visualizations.
- Team sharing, permissions, private channels, admin/audit logs.
- Real authentication/SSO.
- Full analytics/talk-time dashboards.
- Mobile app.
- 100+ language support.
- Recreating marketing-only surfaces.

## Recommended execution order after approval

1. **Deploy and verify** (P0.1).
2. **Close the AI demo risk** (P0.2).
3. **Add the profile/settings placeholder and align branding** (P1.1/P1.2).
4. **Run final full verification and update README/FINAL report.**
5. If time remains and the user explicitly approves: upload UX polish (P1.3).
6. Only then consider transcript editing (P1.4) or soundbites (P2.1).

## Approval gates

- Do not start Phase F until the deployment target and AI strategy are approved.
- Do not make database changes for optional UI features.
- Do not add local-only screens that create a false impression of server persistence.
- After each approved feature: backend tests, type contract, tsc, lint, build, browser verification.
