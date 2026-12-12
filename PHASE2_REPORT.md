# Phase 2 Report — Meetings Library (Meetly)

Phase 2 delivers a fully working meetings library: a normalized SQLite backend with a hand-written
demo library of 8 realistic meetings, a complete CRUD + query API, and a Fireflies-style `/meetings`
route wired to that API with no fake frontend data.

---

## 1. Scope delivered

| Requirement | Status |
| --- | --- |
| 8 normalized entities with UUID PKs, FKs, unique constraints, indexes, cascades, timestamps | ✅ |
| No JSON columns / blobs anywhere in the schema | ✅ |
| Idempotent seed: ≥8 meetings, 20–30 transcript segments each, ordered timestamps | ✅ (8 meetings, 192 segments, 22–28 each) |
| Full meeting CRUD + summary / transcript / action-items endpoints with Pydantic validation | ✅ |
| Service layer (routes stay thin) | ✅ |
| `search`, `participant`, `start_date`, `end_date`, `sort`, `page`, `limit` query params | ✅ |
| `/meetings` route: compact list, header count, debounced search, filters, clear, load more, context menu, create/edit/delete modals, skeletons, empty/error states, toasts | ✅ |
| Modular components, strict TypeScript, no `any` | ✅ |
| Transcript player, AI summary generation, AskFred, audio/video, real-time transcription | ❌ not implemented (out of scope) |

---

## 2. Backend

### 2.1 Data model

Nine tables (8 entities + 2 association tables, `User` counted once):

| Table | Entity | Notes |
| --- | --- | --- |
| `users` | **User** | `id` (UUID PK), `email` (unique, indexed), `name`, timestamps |
| `participants` | **Participant** | `id` (UUID PK), `email` (unique — a person is stored once and reused across meetings), `name`, `title` |
| `meetings` | **Meeting** | `id` (UUID PK), `owner_id` → `users.id` (FK), `title`, `description`, `starts_at`, `duration_minutes`, `status`, timestamps; composite index `ix_meetings_owner_starts_at` |
| `meeting_participants` | **MeetingParticipant** | association table, PK(`meeting_id`, `participant_id`), FKs with `ON DELETE CASCADE`, plus a per-meeting `role` column (`host`, `reviewer`, …) |
| `transcript_segments` | **TranscriptSegment** | `id` (UUID PK), `meeting_id` (FK cascade), `sequence` (unique **per meeting**), `speaker_name`, `participant_id` (FK `SET NULL`), `start_seconds`, `end_seconds`, `text` |
| `summaries` | **Summary** | `id` (UUID PK), `meeting_id` (FK cascade, **unique** — one summary per meeting), `content`, `decisions`, `next_steps` |
| `action_items` | **ActionItem** | `id` (UUID PK), `meeting_id` (FK cascade), `title`, `description`, `assignee_id` (FK `SET NULL`), `due_date`, `status`, `position` (ordering) |
| `topics` | **Topic** | `id` (UUID PK), `name` (unique — topics are shared vocabulary) |
| `meeting_topics` | association | PK(`meeting_id`, `topic_id`), both FKs cascade |

Design notes:

- All PKs are UUID strings generated with `uuid5` (seed) / `uuid4` (API), so seeded ids are stable
  across reinstalls while API-created ids are unique per row.
- `PRAGMA foreign_keys=ON` is enabled on every SQLite connection (engine `connect` event) — without
  it SQLite silently ignores `ON DELETE CASCADE`. Verified: deleting a meeting removed its 28
  transcript segments, 1 summary, 4 action items and 4 participant links (see §4.1).
- `passive_deletes=True` is used on parent relationships so SQLAlchemy issues a single `DELETE` and
  lets the database cascade (verified above).
- `meeting_participants.role` and the `title` column are the only per-relationship attributes; there
  are no JSON columns anywhere.

### 2.2 Endpoints

| Method | Path | Purpose | Verified |
| --- | --- | --- | --- |
| `GET` | `/api/meetings` | List + search + filters + sort + pagination | ✅ 200 |
| `POST` | `/api/meetings` | Create (metadata + participants + topics) | ✅ 201 |
| `GET` | `/api/meetings/{id}` | Detail with participants (incl. roles) + topics | ✅ 200 / 404 |
| `PATCH` | `/api/meetings/{id}` | Partial update (title, description, schedule, participants, topics) | ✅ 200 / 404 / 422 |
| `DELETE` | `/api/meetings/{id}` | Delete + DB-level cascade | ✅ 204 / 404 |
| `GET` | `/api/meetings/{id}/summary` | The meeting's single summary | ✅ 200 |
| `GET` | `/api/meetings/{id}/transcript` | All segments ordered by `sequence` | ✅ 200 |
| `GET` | `/api/meetings/{id}/action-items` | Action items ordered by `position` | ✅ 200 |
| `GET` | `/api/participants` | Distinct people across meetings (powers the filter) | ✅ 200 |
| `GET` | `/api/health` | Phase 1 liveness probe (unchanged) | ✅ 200 |

Query parameters on `GET /api/meetings`:

| Param | Type | Behaviour |
| --- | --- | --- |
| `search` | string ≤200 | Case-insensitive match against title **or** description |
| `participant` | string ≤200 | Case-insensitive substring match against participant **name or email** |
| `start_date`, `end_date` | `YYYY-MM-DD` | Inclusive range against `starts_at` (invalid format → 422) |
| `sort` | `newest` \| `oldest` | Anything else → 422 (Pydantic `Literal`) |
| `page` | int ≥ 1 | Default `1` |
| `limit` | int 1–100 | Default `20` |

Response envelope: `{ items, total, page, limit, pages }`.

Validation highlights (Pydantic):

- `title` required, non-blank (whitespace-only rejected), ≤ 255 chars.
- `starts_at` required and parsed as a real datetime; `duration_minutes` must be ≥ 1.
- `participants` required with **at least one** entry; `email` must match a built-in pattern
  (regex instead of adding the `email-validator` dependency); `name` required per row.
- Blank `title` on `PATCH`, missing/invalid participants on `POST` → **422** with FastAPI's
  `detail` envelope, which the frontend turns into a readable field message.

Serialization: a custom camelCase alias generator on the shared `APIModel` base
(`populate_by_name=True`, `from_attributes=True`), so the HTTP contract stays camelCase
(`startsAt`, `participantCount`, `dueDate`, `nextSteps`) and matches the TypeScript types exactly.

### 2.3 Service layer

All queries and DTO mapping live in `app/services/meeting_service.py`; routes are thin wrappers.

- `list_meetings` builds the `WHERE` clause from the query params, applies sort + `offset/limit`,
  and runs a `COUNT(*)` for the envelope in the same session.
- DTOs are built explicitly rather than via `from_attributes`, because the list shape needs
  `participantCount`, `topics` (names only) and the per-meeting `role` from association rows.
- Participants are resolved **by lowercase email** and reused across meetings; topics are resolved
  by name and reused. Roles are written after `flush()` (association rows only exist then).
- `update_meeting` replaces the participant/topic collections; SQLAlchemy keeps rows for retained
  participants, so an existing `role` survives an update unless a new role is supplied.
- Missing rows raise `NotFoundError`, mapped to a consistent `404 {"detail": …}` by an app-level
  exception handler.
- Delete uses `sqlalchemy.delete(Meeting)` and relies on the database cascade.

### 2.4 Idempotent seed

`app/database/seed.py` runs from the FastAPI lifespan right after `init_db()`.

- **Rule:** seed only when the default owner owns **zero** meetings. Restarting therefore never
  duplicates rows, and a meeting the user deleted stays deleted after a restart.
- Deterministic `uuid5` keys (`meeting|<key>`, `participant|<email>`, `topic|<name>`,
  `segment|<key>|<n>`, …) keep ids stable if the seed ever runs again on an empty library.
- Content is plain Python (no JSON): `seed_types.py` (dataclasses), `seed_meetings.py` (metadata,
  summaries, action items), `seed_transcripts.py` (dialogue), joined by `seed.py`.
- The seeder **validates as it writes** and fails loudly if a transcript key is missing, a segment
  has an empty time range, runs past `duration_minutes`, is out of chronological order, or names a
  speaker who is not a participant of that meeting.

Seeded content (dates are deliberately in the past so date filters are demonstrable):

| # | Meeting | When | Duration | Participants | Segments |
| --- | --- | --- | --- | --- | --- |
| 1 | Sprint Planning — Checkout & Billing Hardening | 2026-11-30 09:30 | 45 min | 4 | 25 |
| 2 | Engineering Standup — Week 48 | 2026-12-01 09:15 | 15 min | 5 | 22 |
| 3 | Product Review — Mobile Onboarding Flow | 2026-12-02 14:00 | 50 min | 4 | 23 |
| 4 | Technical Discussion — Event-Driven Ingestion Pipeline | 2026-12-03 11:00 | 40 min | 4 | 22 |
| 5 | Client Meeting — Northwind Retail Rollout | 2026-12-04 16:00 | 30 min | 4 | 23 |
| 6 | Project Retrospective — Atlas Migration | 2026-12-05 15:00 | 45 min | 4 | 25 |
| 7 | Design Review — Analytics Dashboard v2 | 2026-12-08 13:00 | 45 min | 4 | 24 |
| 8 | Interview Discussion — Senior Backend Candidate | 2026-12-09 10:00 | 60 min | 4 | 28 |

Totals after a fresh seed: `users=1, meetings=8, meeting_participants=33, participants=12,
transcript_segments=192, summaries=8, action_items=36, topics=29, meeting_topics=32`.

Every meeting has a written summary (content + decisions + next steps) and 3–5 action items with
assignees and due dates. Dialogue is written as real back-and-forth: decisions, trade-offs,
objections and follow-ups, not filler.

---

## 3. Frontend

### 3.1 Route and components

`src/app/meetings/page.tsx` (server component, `metadata.title = "Meetings"`) renders the client
container `MeetingsPage`, which owns the query state and the three modals:

| Component | Responsibility |
| --- | --- |
| `MeetingsPage` | Container: wires hooks → header/toolbar/list + modals, holds modal state |
| `MeetingsHeader` | Title, result count badge (`8 meetings` / `3 of 8 meetings`), **New meeting** and **Import** actions |
| `MeetingsToolbar` | Debounced search, participant dropdown (from `/api/participants`), from/to date range, sort dropdown, clear-filters button, fetching spinner |
| `MeetingsList` | Table header row, rows, loading skeleton, empty/error states, footer with `Showing X of Y` + **Load more** |
| `MeetingRow` | Compact row: title, date, duration, avatar stack + names, status badge, context menu; responsive (columns collapse to a meta line below `lg`) |
| `MeetingContextMenu` | Kebab menu → Edit / Delete |
| `MeetingStatusBadge` | Processed / Processing / Failed pill |
| `MeetingForm` | Shared form: title, description, datetime, duration, repeatable name+email rows with add/remove, inline validation |
| `CreateMeetingModal` / `EditMeetingModal` | Modal wrappers around `MeetingForm` (edit is prefilled and keyed by meeting id) |
| `DeleteMeetingDialog` | Confirmation with the meeting title, danger button, in-dialog error |

Phase 1 primitives were reused unchanged: `Modal`, `Dropdown`, `Button`, `SearchInput`, `Avatar`,
`Badge`, `EmptyState`, `Toast`, `format.ts`, `cn()`. `Button` gained one additive `danger` variant
for the delete confirmation.

### 3.2 State

- **`useMeetings`** — owns filters, page-1 query, `loadMore`, and the create/update/delete
  mutations. The search term is debounced 300 ms (`useDebouncedValue`) before it becomes a query
  param. Mutations update the local list immediately (update replaces a row, delete removes it and
  decrements the total) and then silently reload page 1 so filter/sort correctness is authoritative.
  Stale responses are cancelled with `AbortController`; an in-flight "load more" is aborted whenever
  the query changes so old pages can never be appended to a new result set.
- **`useParticipants`** — loads the filter dropdown once.
- **`useRecentMeetings`** (Home) now reads real data through the same API client.

### 3.3 Interactions (all against the real API)

Create meeting (modal, validation, toast, list refresh) · edit meeting (prefilled, replaces row) ·
delete meeting (confirm dialog, row disappears, toast) · debounced title search · participant
filter · from/to date filter · newest/oldest sort · clear filters (appears only when a filter is
active) · load more with a count footer · loading skeletons on first paint · empty state (no
meetings) vs. "no matches" state (filters active, each with the right action) · error state with
Retry when the backend is unreachable.

Honest note on the **Import** button: it opens a toast explaining that transcript import lands in a
later phase. It does not pretend to import anything.

---

## 4. Verification (what was actually run)

### 4.1 Backend

| Check | Result |
| --- | --- |
| `scripts/smoke_test.py` — 60 assertions over a live server | **60 passed, 0 failed** |
| Listing, default sort, `sort=oldest`, pagination (page/pages/no overlap) | ✅ |
| Search, participant name/email, date range, combined filters, invalid `sort` → 422 | ✅ |
| Detail, 404 with `detail`, transcript (20–30 segments, ordered, in-range, speakers are participants), summary, action items, participants | ✅ |
| Create 201 + participant reuse + topic echo; 422 for blank title / no participants / bad email | ✅ |
| PATCH persistence (fresh GET after update), role update, 422 on blank title, 404 on missing id | ✅ |
| DELETE 204 → 404 on re-GET → list back to 8 | ✅ |
| **Cascade** — deleted the seeded interview meeting and counted rows in SQLite: `meetings 8→7`, `transcript_segments −28`, `summaries 8→7`, `action_items −4`, `meeting_participants −4`; `participants` and `topics` retained (they are global, not owned) | ✅ |
| **Idempotency** — wiped `meetly.db`, booted (seeded 8), booted again: counts identical (`meetings=8, transcript_segments=192, summaries=8, action_items=36, participants=12, meeting_participants=33, topics=29, meeting_topics=32`), 8 unique titles | ✅ |
| **Seed sanity** (`scripts/seed_check.py`) — 22–28 segments per meeting, all `end_seconds ≤ duration`, chronological order, every meeting has a summary + action items, every speaker is a participant of that meeting | ✅ all checks passed |
| CORS from `http://127.0.0.1:3000` — GET response header + `OPTIONS` preflight (`DELETE, GET, HEAD, OPTIONS, PATCH, POST, PUT, QUERY`) | ✅ |
| Restart persistence — data survives a full process restart | ✅ |

Run them yourself:

```powershell
cd backend
.\.venv\Scripts\python.exe scripts\smoke_test.py     # needs the server on :8000
.\.venv\Scripts\python.exe scripts\seed_check.py
.\.venv\Scripts\python.exe scripts\db_counts.py
```

### 4.2 Frontend

| Check | Result |
| --- | --- |
| `npm run lint` (eslint) | ✅ 0 errors, 0 warnings |
| `npm run build` (Next 16.5.1, TypeScript strict) | ✅ exit 0, 11 static routes including `/meetings` |
| All 8 routes return 200 from `npm start` (`/`, `/meetings`, `/notebook`, `/askfred`, `/tasks`, `/analytics`, `/integrations`, `/settings`) | ✅ |
| `/meetings` HTML contains the page title, header, search input, participant/sort controls and the loading skeleton | ✅ |
| Built chunks reference `/api/meetings` (the client really calls the API) | ✅ 2 chunks |
| `/api/health` from the running backend | ✅ 200 |

### 4.3 Not machine-verified (stated honestly)

- **No desktop browser was connected to this session**, so the modal/filter/load-more flows were
  not clicked through in a real browser. They are implemented, type-checked and lint-clean, and the
  API contract they depend on is covered by the 60 smoke assertions — but UI interaction itself was
  only verified up to prerendered HTML inspection.
- There is no test framework in `requirements.txt` (`pytest`/`httpx` are not installed), so the
  smoke test is a dependency-free stdlib script that runs against a live server rather than an
  in-process test client.

---

## 5. Not implemented (intentionally, per scope)

Transcript player / seeking / in-transcript search · AI summary generation · AskFred · audio or
video playback · real-time transcription · authentication (a single default owner is used;
`CURRENT_USER` in the frontend and `default_user_email` in the backend agree on `mehak@meetly.app`).

The API already exposes `GET /meetings/{id}/transcript`, `/summary` and `/action-items` so the next
phase can build on them without schema changes.

---

## 6. Running it

```powershell
# backend  (seeds 8 meetings on first boot; safe to restart)
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000

# frontend
cd frontend
npm run build
npm start          # http://localhost:3000/meetings
```

To reset the demo library, stop the backend and delete `backend/meetly.db` — the next boot recreates
the schema and reseeds all 8 meetings.
