# Assignment Requirements

Source of truth: `D:\Downloads\Scaler_SDE_Fullstack_Assignment_-_Fireflies_Clone.pdf` (4 pages).  
This is the functional contract for Meetly. Fireflies UI research is a separate reference.

## 1. Description and constraints

- Build a functional clone of the Fireflies.ai meeting-assistant web application.
- Replicate design, UX and core post-meeting workflows.
- Required experience: browse a meeting library, view interactive transcripts with speakers and
  timestamps, read AI summaries and action items, search transcripts and use a clean productivity UI.
- Focus on the Fireflies experience and meeting/transcript workflows, not real speech-to-text.
- Transcription and AI summaries may be seeded, mocked or generated from uploaded transcript files.
- AI tools are allowed, but the submitter must understand the implementation.

## 2. Technology constraints

| Area | Requirement | Current status |
| --- | --- | --- |
| Frontend | Next.js with TypeScript | Complete |
| Backend | Python FastAPI or Django | FastAPI complete |
| Database | SQLite, own schema | SQLite complete |
| Transcription | Real ASR out of scope; seed/upload/LLM allowed | Complete via seeded/imported transcripts |
| Audio/video | Placeholder or sample file allowed | Real audio for AMI demos; preview clock otherwise |

## 3. Mandatory requirements checklist

### 3.1 Meetings library / dashboard

- [x] Recreate the Fireflies meetings home view.
- [x] List past meetings with title, date, duration and participants.
- [x] Search meetings by title.
- [x] Filter meetings by date.
- [x] Filter meetings by participant.
- [x] Sort by recency.
- [x] Navbar with profile/settings placeholders. **Top-bar profile menu and Settings route.**
- [x] Loading, empty and error states.
- [x] Persistent meeting data.

### 3.2 Meeting / transcript detail view

- [x] Interactive transcript.
- [x] Speaker labels.
- [x] Timestamps.
- [x] Media player area with seek bar.
- [x] Sample/real audio support; honest preview mode when no audio exists.
- [x] Clicking a transcript line seeks the player.
- [x] Playback updates the active transcript turn (reverse synchronization).
- [x] Search within the transcript.
- [x] Highlighted search matches.
- [x] Match count and previous/next navigation.

### 3.3 AI summary and notes

- [x] AI-generated meeting summary section.
- [x] Action items/tasks extracted from the meeting.
- [x] Key topics.
- [x] Outline/chapters.
- [x] Summary may be seeded, mocked or LLM-generated.
- [x] Summary display without requiring Gemini.
- [x] Clearly labelled local extractive fallback when Gemini is unavailable.
- [x] Regeneration endpoint and UI.
- [x] Transactional summary/action/topic persistence.
- [x] Duplicate-safe regeneration that preserves manual action-item edits.
- [ ] Live Gemini verification with a funded key/quota. **External quota blocked; fallback verified.**

### 3.4 Meeting management / CRUD

- [x] Create a meeting via form.
- [x] Create a meeting by pasting a transcript.
- [x] Create a meeting by uploading a transcript file.
- [x] Create a meeting from a recording + optional transcript.
- [x] Edit meeting metadata (title, participants, date, duration, description).
- [x] Delete a meeting with confirmation.
- [x] Add action items.
- [x] Edit action items.
- [x] Complete/reopen action items.
- [x] Persist meetings, transcripts, summaries and action items.
- [x] Cascade child records on meeting deletion.
- [x] Delete/replace attached audio safely.

### 3.5 Fireflies experience

- [x] Navigation and layout (library + detail view).
- [x] Transcript and summary panels.
- [x] Forms and modals.
- [x] Search and filters.
- [x] Notifications/toasts.
- [x] Settings placeholders.
- [x] Responsive desktop/mobile shell.
- [x] Consistent visual language across required pages.
- [x] Profile placeholder in the navbar (see 3.1).

## 4. Bonus requirements

### 4.1 Comments / highlights / soundbites

- [x] Transcript highlights.
- [x] Transcript comments.
- [x] Edit/delete comments.
- [x] Highlight-only filter.
- [x] Persistence and cascade.
- [ ] Soundbite/clip extraction. **Missing; optional.**

### 4.2 Export transcript or summary

- [x] Transcript TXT export.
- [x] Transcript VTT export.
- [x] Summary Markdown export.
- [x] Full PDF meeting packet.
- [x] Export availability endpoint.
- [x] Honest rejection of VTT when timing is estimated.

### 4.3 Global search

- [x] Search across meeting titles.
- [x] Search across participants.
- [x] Search across transcripts.
- [x] Search across summaries.
- [x] Search across topics.
- [x] Result snippets and transcript timestamp links.
- [x] Global search UI and keyboard shortcut.

### 4.4 Tags / topics and filtering

- [x] Topic directory.
- [x] Topic filter on the meetings library.
- [x] Notebook tags with add/remove/filter/search and normalization.

### 4.5 LLM-powered meeting Q&A

- [x] AskFred meeting-scoped question answering.
- [x] AskFred all-meetings mode.
- [x] Grounded references and citation validation.
- [x] Suggestions, loading/error states and client history.
- [x] Inline AskFred on Uploads.
- [x] Labelled local extractive fallback when Gemini is unavailable.
- [ ] Live model answers with a funded key/quota. **External quota blocked; fallback verified.**

### 4.6 Dark mode

- [x] Dark theme.
- [x] Light theme.
- [x] System theme.
- [x] Persisted preference.
- [x] Pre-hydration application.

## 5. Sample data requirements

- [x] Seed several meetings.
- [x] Full transcripts with speaker labels and timing.
- [x] Summaries.
- [x] Action items.
- [x] Topics/chapters.
- [x] Immediately usable app on a clean database.
- [x] Extra real AMI demo recordings with automatic transcripts, clearly attributed.

Current seeded/verified database:

- 10 meetings (8 synthetic + 2 AMI)
- 202 transcript segments
- 15 participants
- 8 summaries
- 36 action items
- 29 topics
- 32 meeting-topic links

## 6. Database requirements

- [x] Custom schema.
- [x] Normalized entities and many-to-many links.
- [x] Primary keys and UUIDs.
- [x] Foreign keys and cascade/set-null rules.
- [x] Unique constraints.
- [x] Indexes for common filters and ordering.
- [x] Additive startup migrations.
- [x] SQLite foreign-key enforcement.
- [x] Audio metadata in the DB; bytes on disk.

## 7. Documentation requirements

- [x] Setup instructions.
- [x] Tech stack.
- [x] Architecture overview.
- [x] Database schema overview.
- [x] API overview.
- [x] Assumptions.
- [x] Known limitations.
- [x] Test commands.
- [x] Demo walkthrough.
- [ ] Deployment URL in README. **Missing.**

## 8. Deliverables

| Deliverable | Status |
| --- | --- |
| Public GitHub repository containing `frontend/` and `backend/` | Complete |
| README with setup, architecture, database and API | Complete |
| Hosted working link | **Missing** |
| Submit both GitHub and deployed links | **Pending deployment** |
| Original work | Complete |
| Interview-ready understanding | Needs final owner review |

## 9. Evaluation criteria mapping

| Criterion | Current evidence | Risk |
| --- | --- | --- |
| Functionality | 469 backend checks pass; `phase4_smoke_test.py` 32/32 with fallback; browser flows verified | True live Gemini external quota |
| UI/UX | Fireflies-style rail/sidebar/topbar, home, date-grouped meetings, detail, notebook, tasks, drop-zone uploads, Meetly branding | None significant |
| Database design | 13 normalized tables, FKs/indexes/cascades | None significant |
| Backend/API design | Routers, schemas, services, validation, error envelope, type contract | None significant |
| Code quality | TypeScript, lint, build pass; modular components | Local-only extras must be explained |
| Code modularity | Routers/services/schemas/hooks/components separated | None significant |
| Code understanding | Reports/tests exist, but owner must be able to explain | Final walkthrough recommended |
| Deployment | Not deployed | **Must fix before submission** |

## 10. Explicitly out of scope

- Real-time bot joining live calls.
- Automatic speech-to-text.
- Real integrations/OAuth (Zoom, Google Meet, calendar, CRM).
- Team sharing/collaboration.
- Real authentication.
- Full enterprise analytics, billing, voice agents and AI Skills.
- Recreating every marketing feature seen on Fireflies.ai.

## 11. Requirement-to-implementation references

- Feature matrix and evidence: `ASSIGNMENT_GAP_ANALYSIS.md`
- Fireflies visual reference: `FIREFLIES_UI_AUDIT.md`
- Product research: `FIREFLIES_RESEARCH.md`
- Implementation plan: `IMPLEMENTATION_ROADMAP.md`
- Final status after approval: `FINAL_COMPLETION_REPORT.md`
