# Phase 8 — Notebook

Date: 12 December 2026

Status labels used in this report:

- **IMPLEMENTED AND TESTED**
- **IMPLEMENTED BUT NOT VERIFIED**
- **PARTIALLY IMPLEMENTED**
- **NOT IMPLEMENTED**
- **BLOCKED BY EXTERNAL DEPENDENCY**

Everything below was executed against the running application in this working tree. Backend checks
ran sequentially against `http://127.0.0.1:8000`; the frontend was checked with TypeScript, ESLint, a
production build and the in-app browser at `http://localhost:3000`.

---

## 1. Result summary

The Notebook is now a real, persistent module rather than the Phase 7 placeholder. It supports
personal and meeting-linked notes, rich-text formatting, tags, pinning, search, filters, sorting,
explicit saves with unsaved-change protection, sanitized HTML persistence, and prefill actions from
meetings, AI summaries and transcript turns.

**No localStorage or client-only store is used for notes.** Every note and tag is stored in SQLite
through the API. The dashboard starts empty on a fresh database; no fake notes were inserted.

---

## 2. Requirement-wise status

| Requirement | Status | Evidence |
| --- | --- | --- |
| Inspect and extend the existing Notebook route/models/API | IMPLEMENTED AND TESTED | Reused the existing route and repository architecture; new Note/Tag models, service, schema and router |
| Dashboard title and description | IMPLEMENTED AND TESTED | `/notebook` header: "Notebook" + "Organize your ideas and meeting insights." |
| Create Note action | IMPLEMENTED AND TESTED | Modal with title, rich text, meeting link, tags and pin; browser create flow |
| Search notes | IMPLEMENTED AND TESTED | Server-side search on title and sanitized content; `notebook_check.py` + browser |
| All / Meeting / Personal / Pinned filters | IMPLEMENTED AND TESTED | Filter buttons and API query params; browser Personal/Pinned checks |
| Updated / created / alphabetical sorting | IMPLEMENTED AND TESTED | `sort=updated\|created\|title`; API and UI dropdown |
| Cards with preview, category, meeting, tags, updated time | IMPLEMENTED AND TESTED | `NoteCard`; browser card checks |
| Pin and note actions | IMPLEMENTED AND TESTED | Pin/unpin from modal and card menu; view/edit/delete menu |
| Note create/edit/read | IMPLEMENTED AND TESTED | `POST`, `PATCH`, `GET`; browser create/edit/view |
| Explicit save or autosave | IMPLEMENTED AND TESTED | Explicit **Create note** / **Save changes** with a saving state |
| Unsaved-change protection | IMPLEMENTED AND TESTED | `window.confirm("Discard unsaved changes?")` on close; dialog observed in browser |
| Delete confirmation | IMPLEMENTED AND TESTED | Card menu → confirmation dialog → 204; browser deleted the note |
| SQLite persistence | IMPLEMENTED AND TESTED | Note survived a uvicorn restart with content and tags intact |
| H1/H2/H3, bold, italic, underline | IMPLEMENTED AND TESTED | Toolbar buttons; browser produced `<b>`; API preserved `<strong>`/`<u>` after save |
| Bullet, numbered, checklist lists | IMPLEMENTED AND TESTED | Toolbar + checklist toggle; browser showed `data-checked` changing and persisted checklist HTML |
| Links and basic formatting | IMPLEMENTED AND TESTED | Link prompt, blockquote/code CSS; safe link protocols only |
| Formatting preserved after save/reload | IMPLEMENTED AND TESTED | View dialog after save/reload retained headings, bold, italic, underline, checklist and links |
| Backend rich-text sanitization | IMPLEMENTED AND TESTED | Bleach allow-list; 4 sanitization checks in `notebook_check.py` |
| Searchable meeting selector | IMPLEMENTED AND TESTED | `MeetingSelector` queries `/api/meetings?search=`; browser linked "Sprint Planning" |
| Linked meeting display and navigation | IMPLEMENTED AND TESTED | Card + view dialog; href included the transcript timestamp (`?t=60`) |
| Unlink without deleting the note | IMPLEMENTED AND TESTED | `PATCH { meetingId: null }`; category becomes personal, note remains |
| Add to Notebook on meeting detail | IMPLEMENTED AND TESTED | Header action prefilled the meeting and saved from the browser |
| Note from saved AI summary | IMPLEMENTED AND TESTED | "Save summary to Notebook" prefilled overview/decisions/next steps and source badge |
| Note from transcript segment with timestamp | IMPLEMENTED AND TESTED | Per-turn action prefilled speaker, quote and 1:00 timestamp; saved note linked to `?t=60` |
| Add/remove tags | IMPLEMENTED AND TESTED | Tag input with Enter/comma and removal; API replacement check |
| Filter/search by tag | IMPLEMENTED AND TESTED | `tag` API filter; tag dropdown in the dashboard; tag filter check in suite |
| Normalized relationship, no duplicate strings | IMPLEMENTED AND TESTED | Lowercase/whitespace normalization, per-user unique tag, note/link deduplication |
| Suggested notes/tags endpoints | IMPLEMENTED AND TESTED | All eight routes implemented under `/api` |
| Camel-case responses | IMPLEMENTED AND TESTED | `NoteOut` / `TagOut` alias generator; contract check passed |
| UUIDs and default-user ownership | IMPLEMENTED AND TESTED | UUID primary keys; every query filtered by the default owner |
| Safe, idempotent migrations | IMPLEMENTED AND TESTED | `checkfirst=True` table creation; restart preserved existing data |
| Existing cascade conventions | IMPLEMENTED AND TESTED | Meeting delete detaches notes; note/tag delete removes link rows |
| Preserve Phase 1–7 data and features | IMPLEMENTED AND TESTED | Regression suites passed; existing meeting/audio/transcript/summary rows unchanged |
| No fake frontend data | IMPLEMENTED AND TESTED | Empty state until the user creates a note |
| No secrets in source | IMPLEMENTED AND TESTED | `.env` remains ignored; no key is returned by the API |

---

## 3. Data model and migrations

### Tables

| Table | Columns | Relationships / rules |
| --- | --- | --- |
| `notes` | `id`, `user_id`, `meeting_id`, `title`, `content`, `category`, `is_pinned`, `source`, `source_segment_id`, `source_start_seconds`, timestamps | UUID id; `user_id` cascades; `meeting_id` uses `SET NULL`; `source_segment_id` uses `SET NULL`; indexes for user+updated, user+pinned, user+category |
| `tags` | `id`, `user_id`, `name`, `created_at` | UUID id; `unique(user_id, name)`; user cascade |
| `note_tags` | `note_id`, `tag_id` | Composite primary key; both sides cascade |

### Derived and normalized fields

- `category` is **not accepted from the client**. The service derives `meeting` when a meeting is
  linked and `personal` otherwise. Unlinking sets it back to `personal`.
- `source` is one of `manual`, `meeting`, `transcript`, `summary`.
- A transcript source stores the segment id and start second. Linking to a different meeting clears
  stale segment/timestamp values.
- Tags are trimmed, lowercased, whitespace-collapsed, de-duplicated per note and reused per user.
- Note HTML is sanitized on every create and update before persistence.

### Migration behavior

`backend/app/database/migrations.py` calls `_create_notebook_tables()` on startup. Each table is
created with `checkfirst=True`, so:

- a fresh database gets the three tables from `create_all()`;
- an existing Phase 1–7 database gains only the missing tables;
- no existing table, column or row is dropped or rewritten.

A note created before an API restart was readable afterwards with the same title, content and tag,
confirming persistence across the restart.

---

## 4. API

| Method | Path | Behavior |
| --- | --- | --- |
| `GET` | `/api/notes` | Search (`q`), `category`, `pinned`, `tag`, `sort`, `page`, `limit`; pinned notes first |
| `POST` | `/api/notes` | Create sanitized note; optional meeting/segment link and tags; 201 |
| `GET` | `/api/notes/{id}` | Note with embedded meeting summary and tags |
| `PATCH` | `/api/notes/{id}` | Title/content/pin/tags/source and meeting link or unlink; 200 |
| `DELETE` | `/api/notes/{id}` | Delete note and its link rows; 204 |
| `GET` | `/api/tags` | All tags for the owner with note counts |
| `POST` | `/api/tags` | Create or reuse a normalized tag; 201, idempotent for the same name |
| `DELETE` | `/api/tags/{id}` | Delete a tag and its associations; notes remain; 204 |

Validation:

- blank title → `422`;
- unknown meeting → `404`;
- unknown or other-meeting segment → `404`;
- unknown note/tag → `404`;
- over-long title/content/tag or more than 12 tags → `422`;
- a segment without a linked meeting → `422`.

Errors use the existing `{"detail": ...}` envelope. Responses are camelCase through the shared
`APIModel` alias generator.

### Sanitization allow-list

Allowed tags: `h1`, `h2`, `h3`, `p`, `br`, `strong`, `b`, `em`, `i`, `u`, `ul`, `ol`, `li`, `a`,
`blockquote`, `code`, `pre`, `hr`, `div`, `span`.

Allowed attributes: link `href`/`title`, checklist `data-type`/`data-checked`, `span.class`.
Allowed protocols: `http`, `https`, `mailto`.

Scripts, event-handler attributes (for example `onerror`), `style`, comments and `javascript:` URLs
are stripped. `notebook_check.py` verifies script removal, handler removal, `javascript:` removal and
that `<strong>` formatting survives.

---

## 5. Frontend behavior

### Route and components

- `src/app/notebook/page.tsx` renders the real `NotebookPage`.
- `src/components/notebook/NotebookPage.tsx` — header, create action, search, filters, sort, tag
  menu, loading/empty/error states, cards, load more and dialog orchestration.
- `NoteCard.tsx` — preview, category/source badges, meeting name, tags, updated time, pin indicator
  and a view/edit/pin/delete menu.
- `NoteModal.tsx` — create/edit form with title, `RichTextEditor`, searchable meeting selector, tag
  input, pin control and unsaved-change confirmation.
- `RichTextEditor.tsx` — `contentEditable` toolbar with `execCommand`-based headings, emphasis,
  lists, checklist insertion/toggle and links. The editor is deliberately small; no editor package
  was added.
- `NoteViewModal.tsx` — sanitized read view, source/meeting/tags/updated metadata and timestamp link.
- `DeleteNoteDialog.tsx` — explicit delete confirmation and error display.
- `MeetingSelector.tsx` — debounced meeting search, loading/error/empty states, unlink control.
- `TagInput.tsx` — Enter/comma tags, backspace removal, suggestions and a 12-tag cap.

### State and data access

- `useNotes` performs server-side queries with a 300 ms debounced search, pagination and refresh
  after mutations; abort controllers prevent stale responses.
- `useNoteTags` loads the tag directory and is refreshed after a save or delete.
- `src/lib/api.ts` adds `notesApi` and `noteTagsApi` using the existing `request`/`withQuery` helpers.
- `src/types/note.ts` is the hand-written contract checked by `type_contract_check.py`.

### Explicit save and protection

There is no autosave. The footer action creates or saves the note. Closing the dialog while `dirty`
shows a browser confirm; the dialog stays open when the user cancels. A note is only rendered as HTML
after the backend returns sanitized content.

### Card and view behavior

- Clicking a card opens the read dialog.
- The card menu supports View, Edit, Pin/Unpin and Delete (danger styling).
- A linked meeting shows its title; a transcript-derived note also shows the `m:ss` timestamp.
- The read dialog links to `/meetings/{id}?t={seconds}` when a timestamp exists.

---

## 6. Meeting integrations

| Entry point | What is prefilled | Browser result |
| --- | --- | --- |
| **Add to Notebook** in the meeting header | Meeting id/title/date, title `"{meeting} — note"`, source `meeting` | Created note, "Saved to Notebook" toast |
| **Save summary to Notebook** in the summary panel | Meeting, title `"{meeting} — AI summary"`, overview/decisions/next steps HTML, source `summary` | Prefill confirmed; note saved |
| **Save to notebook** on a transcript turn | Meeting, speaker/quote, `sourceSegmentId`, start second, source `transcript` | Title `"Note from 1:00 — Elena Petrova"`, source badge and timestamp link `?t=60` |

The meeting selector in the note modal uses the existing meetings list endpoint and can unlink the
meeting. Unlinking keeps the note and changes it to a personal note. Deleting a meeting detaches its
notes, resets meeting/transcript provenance and keeps the note content.

---

## 7. Tests and actual results

All suites were run sequentially to avoid shared-database interference.

| Command | Result |
| --- | --- |
| `scripts\notebook_check.py` | **48 passed, 0 failed** |
| `scripts\smoke_test.py` | **60 passed, 0 failed** |
| `scripts\phase3_smoke_test.py` | **24 passed, 0 failed** |
| `scripts\phase5_features_check.py` | **58 passed, 0 failed** |
| `scripts\annotations_check.py` | **35 passed, 0 failed** |
| `scripts\recording_upload_check.py` | **22 passed, 0 failed** |
| `scripts\type_contract_check.py` | exit 0 — `RESULT: type contract matches the API` (includes Note, NoteMeeting, NoteTag, NoteListResponse, NoteTagCount, NoteTagListResponse) |
| `scripts\seed_check.py` | `RESULT: all seed checks passed` |
| `scripts\db_counts.py` | notes/tags/link rows all zero after cleanup |
| `npx tsc --noEmit` | exit 0 |
| `npm run lint` | exit 0 |
| `npm run build` | exit 0; `/notebook` appears as a static route |

### `notebook_check.py` coverage (48 checks)

- create/read, linked meeting, derived meeting category, embedded meeting summary, tags normalized
  and de-duplicated;
- script tags, event handlers and `javascript:` links removed; `<strong>` retained;
- pin, title/content edit, tag replacement and underline persistence;
- personal note creation, title/content search, category filter, pinned filter, tag filter,
  alphabetical sort;
- transcript note creation with segment id and start second;
- unlink clears meeting, category becomes personal, stale source fields clear and provenance resets
  to manual;
- unknown meeting, unknown segment, segment from a different meeting, blank title and unknown note
  validation;
- tag create/list, case-insensitive idempotency, delete and unknown-tag 404;
- meeting deletion keeps the note and unlinks it;
- note delete returns 204 and subsequent read returns 404;
- cleanup in a `finally` block even if a check fails.

### Persistence check

A temporary note with a tag was created, uvicorn was restarted, and `GET /api/notes/{id}` still
returned the title, content and tag. The note and orphaned test tags were then deleted.

### Frontend checks

`tsc`, ESLint and the production build all exited `0`. The build output included `/notebook` as a
static route. Browser console logs for `/notebook` and the meeting detail page contained no messages
during the verified flows.

---

## 8. Browser verification

| Flow | Result |
| --- | --- |
| Empty `/notebook` | "Your notebook is empty", create action available, 0 notes |
| Create dialog | Title, rich-text toolbar, meeting selector, tag input, pin control and Create action rendered |
| Real typing | Pressing `a`–`f` into the editor produced `abcdef` in order with the caret still in the editor |
| Formatting | Selecting text and clicking Bold produced `<b>abcdef</b>`; checklist insertion produced `ul[data-type="checklist"]` |
| Checklist toggle | Clicking the check changed `data-checked` from `false` to `true` and the glyph from ☐ to ☑ |
| Unsaved protection | Closing a dirty create dialog showed "Discard unsaved changes?" |
| Create with metadata | Pinned note with the "planning" tag and linked "Sprint Planning" meeting appeared as `1 note`, pinned, tagged and meeting-labelled |
| Read view | Dialog rendered `h2`, `strong`, `em`, `u`, checklist, link, meeting and tag |
| Transcript timestamp link | View dialog href was `/meetings/c434d40a-…?t=60` |
| Search | Searching "formatting" kept the matching card |
| Filters | Personal filter showed "No notes match these filters" for the meeting note |
| Meeting detail header | **Add to Notebook** prefilled the meeting and "… — note" title; saving showed "Saved to Notebook" |
| Summary action | **Save summary to Notebook** prefilled the AI overview/decisions/next steps and "From AI summary" badge |
| Transcript action | A transcript turn prefilled a speaker quote, "From transcript" badge and `1:00` timestamp |
| Edit | Editing the title showed "Note updated" and the card changed |
| Delete | Card menu → "Delete note?" → confirm showed "Note deleted"; the count dropped from 4 to 3 |
| Pin toggle | Card menu unpinned the note; Pinned filter no longer returned it |
| Delete last note | Card delete reduced the list to `0 notes` and restored the empty state |
| Console | No browser console messages on the verified pages |

The temporary notes created by the browser checks were deleted. Current database note/tag counts are
zero, so the module ships in its honest empty state.

---

## 9. Known limitations

1. **Explicit save only.** There is no autosave and no draft recovery after a hard refresh; the
   editor asks before discarding unsaved changes on close.
2. **Lightweight editor.** Formatting is limited to the requested headings, emphasis, lists,
   checklists and links. Tables, images, colours and paste-from-Word fidelity are not supported.
3. **Self-authored HTML sanitization.** The backend allow-list is intentionally conservative, so
   uncommon markup pasted by a user may be simplified.
4. **No authentication.** Notes belong to the existing single default owner; per-account sharing and
   collaboration are not implemented.
5. **No version history.** Editing replaces the previous note content; there is no revision browser.
6. **Tag management is scoped to notes.** The tag directory is available through the API and the
   note editor, but there is no separate global tag-settings screen.
7. **Notebook starts empty.** No demo notes are seeded, matching the "no fake frontend data" rule.
8. **Live Gemini remains quota-blocked** for the summary/AskFred live checks; offline and mocked
   suites pass. This is unchanged from Phase 7 and does not affect Notebook storage or browsing.

---

## 10. Files added or modified for Phase 8

### Backend — added

- `app/models/note.py` — `Note`, `Tag`, `note_tags`
- `app/schemas/note.py` — create/update/out/list/tag contracts
- `app/services/note_service.py` — CRUD, filters, ownership, links, sanitization
- `app/api/routes/notes.py` — notes and tags routes
- `scripts/notebook_check.py` - 48-check live suite

### Backend — modified

- `app/main.py` — register the notes router
- `app/models/__init__.py`, `app/models/user.py`, `app/models/meeting.py` — relationships
- `app/schemas/__init__.py` — schema exports
- `app/database/migrations.py` — idempotent notebook tables
- `app/services/meeting_service.py` — detach notes before deleting a meeting
- `requirements.txt` — `bleach==6.4.0`
- `scripts/db_counts.py` — notebook counts
- `scripts/type_contract_check.py` — notebook contracts and round-trip

### Frontend — added

- `src/types/note.ts`
- `src/lib/note.ts`
- `src/hooks/useNotes.ts`
- `src/hooks/useNoteTags.ts`
- `src/components/notebook/NotebookPage.tsx`
- `src/components/notebook/NoteCard.tsx`
- `src/components/notebook/NoteModal.tsx`
- `src/components/notebook/NoteViewModal.tsx`
- `src/components/notebook/DeleteNoteDialog.tsx`
- `src/components/notebook/RichTextEditor.tsx`
- `src/components/notebook/MeetingSelector.tsx`
- `src/components/notebook/TagInput.tsx`

### Frontend — modified

- `src/app/notebook/page.tsx` — real page
- `src/lib/api.ts` — notes/tags client
- `src/app/globals.css` — note content and checklist styles
- `src/components/meeting-detail/MeetingDetailHeader.tsx` — Add to Notebook
- `src/components/meeting-detail/MeetingDetailContent.tsx` — note draft/prefill orchestration
- `src/components/meeting-detail/SummaryPanel.tsx` — summary-to-notebook action
- `src/components/meeting-detail/TranscriptPanel.tsx` and `TranscriptSegmentRow.tsx` — segment action

### Documentation

- `README.md` — Notebook feature, API, testing, walkthrough and limitations
- `FINAL_COMPLETION_REPORT.md` — Phase 8 status and counts
- `PHASE8_REPORT.md` — this report

---

## 11. Current database and workspace state

After all suites and cleanup:

| Table | Rows |
| --- | --- |
| users | 1 |
| meetings | 10 (8 synthetic + 2 AMI) |
| meeting_participants | 36 |
| participants | 15 |
| transcript_segments | 202 |
| transcript_annotations | 0 |
| summaries | 8 |
| action_items | 36 |
| topics | 29 |
| meeting_topics | 32 |
| notes | 0 |
| tags | 0 |
| note_tags | 0 |

- Two AMI demo recordings remain in audio storage.
- Backend: `127.0.0.1:8000`; frontend production: `localhost:3000`.
- The Phase 8 changes are local and uncommitted; no commit or push was made in this pass.
