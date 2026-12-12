# Fireflies.ai Product Research

Research date: 12 December 2026  
Method: public website, product pages, and public Fireflies Knowledge Base articles. No account,
paid plan, private workspace, or authentication boundary was bypassed. Features that require a
logged-in workspace are marked **not publicly verified** instead of being guessed.

## 1. Sources reviewed

- <https://fireflies.ai/> — current product positioning and product map
- <https://fireflies.ai/features> — feature overview
- <https://fireflies.ai/notetaker> — capture/transcription/summary positioning
- <https://guide.fireflies.ai/articles/1193528158-what-is-fireflies-ai>
- <https://guide.fireflies.ai/articles/4827382971-find-and-manage-your-meetings-in-fireflies>
- <https://guide.fireflies.ai/articles/9828022173-learn-about-fireflies-channels-to-organize-your-meetings>
- <https://guide.fireflies.ai/articles/6653885315-learn-about-the-fireflies-notepad>
- <https://guide.fireflies.ai/articles/9547055509-Fireflies-AI-Meeting-Summaries%3A-View%2C-Customise%2C-Expand%2C-Regenerate>
- <https://guide.fireflies.ai/articles/6556345325-askfred-get-answers-from-a-specific-meeting-in-fireflies-and-get-answers>
- <https://guide.fireflies.ai/articles/1512776728-global-askfred-get-answers-from-past-meetings-connected-apps-and-web-search>
- <https://guide.fireflies.ai/articles/3893959957-how-to-upload-and-transcribe-audio-or-video-files-in-fireflies>
- <https://guide.fireflies.ai/articles/4577578901-how-to-search-and-find-your-meetings>
- <https://guide.fireflies.ai/articles/7181746933-learn-about-collaboration-features-in-fireflies>
- <https://guide.fireflies.ai/articles/3319752033-how-to-download-transcripts-summaries-and-meeting-recordings-from-fireflies>
- <https://guide.fireflies.ai/articles/1574234155-leran-about-the-tasks-feed>
- <https://guide.fireflies.ai/articles/7665784907-fireflies-settings-complete-overview-configuration-guide>
- The supplied product screenshot of the Uploads workspace was used as a UI reference only.

## 2. Product positioning

Fireflies currently positions itself as an “AI teammate” rather than only a meeting notetaker.
The public product map includes:

- AI notetaker for meetings: recording, transcription, summaries, decisions and action items.
- Email Assistant, Slack Assistant, voice dictation and Voice Agents.
- Global AskFred across meetings, connected apps and web search.
- Knowledge Base, Notebook, Tasks, Personal Assistant, Analytics, FredBots and Live Assist.
- Integrations across meeting platforms, email, Slack, Notion, CRMs, project tools and ATS tools.
- Enterprise security, privacy and admin controls.

For the assignment, the important product surface is the post-meeting workflow: meetings library →
meeting notepad → transcript/summary/tasks → search and follow-up. The broader “AI teammate”
products are context for visual direction, not requirements.

## 3. Observed navigation and shell

Publicly visible screenshots and public guides show a consistent app shell:

- Narrow left icon rail for permanent destinations.
- A secondary Meetings/Notebook sidebar with Channels.
- Top bar with search, plan/trial state, upgrade, notifications and Capture.
- Main workspace with list, detail or Chat panels.
- A right-side AskFred panel on some screens.

### Meetings/Notebook sidebar

The public Channels guide describes these default Channels:

| Channel | Purpose |
| --- | --- |
| My Meetings | Meetings the user hosted or created |
| All Meetings | Every meeting available to the user, including shared/voice/desktop/uploads |
| Voice Agent Meetings | Calls handled by Fireflies Voice Agents |
| Uploads | Uploaded audio/video processed into transcripts and notes |

Custom Channels are folders for teams, projects, clients or workflows. Public Channels use `#`;
Private Channels use a lock and are only available on higher plans. Channels can be created,
renamed/deleted by owners, and meetings can be added, moved, removed or bulk-managed.

The supplied screenshot adds a channel-centric Uploads state:

- `Search channels`
- My Meetings, All Meetings, Voice Agent Meetings, Uploads
- `NEW` badge next to Uploads
- `All channels`
- Empty state: “Create channels to organize your conversations”
- `+ Channel`

This is a useful visual reference for Meetly, but **channels are not a mandatory assignment
feature**.

### Top bar

Public screenshots show:

- Search
- Free-plan or meeting allowance state
- Upgrade
- Notifications with a small unread dot
- Capture with a dropdown
- Trial banner above the app in some sessions

The assignment only requires profile/settings placeholders, notifications and a Fireflies-like
shell. Exact paid-plan UI is not required.

## 4. Meetings library and discovery

Public guide behaviour:

- Meetings are grouped by date and available through Channels.
- Search across meetings and transcripts.
- Filters include host, participant, channel and date range (presets and custom range).
- Meeting cards/rows show title, host, date/time, language and participant information.
- Hovering a meeting exposes Details, Move to Channel, Rename and Delete.
- Bulk selection supports Move and Delete.
- A right-side AskFred panel can answer questions about the selected Channel.
- Detail/quick actions include meeting info, privacy, channels, invited/attended participants,
  summary and host.

Relevance to Meetly: **high**. The assignment explicitly requires title/date/duration/participants,
title/date/participant filters, and recency sorting. Date grouping, hover actions and bulk actions
are optional polish.

## 5. Meeting detail / Notepad

Public guide behaviour:

- Two-panel layout: AI summary and notes on the left, transcript on the right.
- Panels can be expanded or switched to focus mode.
- A media player/video can be shown; playback is synchronized with the transcript.
- Clicking a timestamp seeks playback; the active transcript turn follows playback.
- Transcript supports search/find, replace, editing, undo/redo and speaker correction.
- A collapsible tool sidebar offers Smart Search, Index, Soundbites, Comments and Bookmarks.
- A three-dot meeting menu offers Share, Regenerate notes, Rename, Language and Meeting Info.
- Notes can be sent to integrations or downloaded.
- AskFred is available in the meeting notepad as a side chat.
- Action items can have Create/Draft links that open AskFred.

Relevance to Meetly: **very high**. Interactive transcript, seek/sync, in-transcript search and
summary/tasks are explicit assignment requirements. Transcript editing, soundbites, bookmarks and
focus mode are optional parity features.

## 6. Transcripts and media

Publicly documented behaviour:

- Speaker-labelled transcripts in 100+ languages with auto language detection.
- Timestamps and word-by-word captions in video playback.
- Playback speed, seek, skip silence.
- Highlight transcript text, create bookmarks and soundbites.
- Search within the transcript and edit it.
- Comments and reactions on transcript moments.
- Download transcript as PDF, DOCX, SRT, CSV, JSON or MD.

Assignment requirement is narrower: interactive transcript with labels/timestamps, a seekable
player, transcript-to-player seeking, and transcript search with highlighted matches.

## 7. AI summaries and notes

Public guide behaviour:

- Summary appears in the Notes tab of the meeting.
- Default General Summary includes keywords, overview, structured notes, time-stamped notes/chapters
  linked to the transcript, and action items assigned to speakers.
- Users can change notes length, switch templates (General, 1:1, Team Meeting, Standup, sales etc.),
  add/remove sections, create custom templates, preview them and set a default.
- Summary points can be expanded for more context (paid plans).
- Summary can be regenerated after transcript correction or template changes.
- Summaries can be downloaded or copied.

Assignment requirement: AI-generated summary, action items, key topics/outline/chapters, with
seeded/mocked/LLM generation all acceptable. Full template customization is not required.

## 8. Action items and tasks

Public guide behaviour:

- Action items are extracted from meeting content and associated with speakers.
- Tasks can be created manually, assigned to self/teammates/participants/groups/emails, or left
  unassigned.
- Users can mark tasks complete, delete them and manage a Tasks Feed.
- Tasks can integrate with external task tools.

Assignment requirement: add/edit/complete action items and persist them. Ours already satisfies
this; a full task feed is optional.

## 9. Notebook and Channels

Publicly documented Notebook/Channels behaviour:

- Meetings are organized into default and custom Channels.
- Channel pages can contain meeting lists and AskFred scoped to that Channel.
- Channels can be public/private, created and deleted.
- Meetings can be moved between Channels without deleting them.
- Uploads is a default Channel with recording upload and processing status.
- The supplied screenshot shows a channel sidebar, Uploads view, inline AskFred and local channel
  creation.

Relevance to Meetly: **medium**. The assignment does not require Channels, but they are a strong
visual shorthand for the Fireflies notebook experience. Meetly currently has a visually similar
local channel sidebar and a persistent Notes module, but the channel list itself is browser-local.

## 10. AskFred

Publicly documented behaviour:

- Meeting-specific AskFred and Global AskFred.
- Suggested prompts and prompt pills.
- Context can be a meeting, person, user group or connected app.
- Global AskFred supports web search, connectors, follow-up context and generated outputs such as
  reports, kanban boards, checklists, timelines and tables.
- Answers can be copied and rated.
- AskFred may use different live/search scopes.

Assignment requirement: optional LLM-powered “ask a question about this meeting” chat. Meetly’s
grounded AskFred is already above the mandatory baseline. Global connectors/web search are out of
scope.

## 11. Uploads and processing

Public guide behaviour:

- Supported formats: MP3, M4A, WAV audio; MP4, WEBM video on paid plans.
- Limits: 100 MB video / 500 MB audio (free tier), up to 150 minutes; paid plans allow larger video.
- Workflow: Meetings → Uploads → Browse Files or drag/drop → choose language → optionally set
  meeting date/time → Upload → processing status → meeting appears in Uploads and the meeting
  timeline.
- A recap is only generated for recordings longer than three minutes; no-speech files produce no
  transcript/summary.
- Uploaded recordings count toward processing allowances.

The supplied screenshot shows the upload state in detail:

- Large dotted drop zone with upload icon.
- “Upload audio or video recordings”
- Size and format explanation with a “Supported formats” link.
- `Browse Files`.
- Uploading dialog with language selector, file name/type, time remaining, progress indicator,
  Cancel and Uploading button.
- Right-side AskFred with a “Connect Slack and Gmail” banner.

Relevance to Meetly: **medium-high for polish**. Meetly already has a real combined recording +
transcript upload pipeline, but its UI is a modal and only supports MP3/WAV. The assignment allows
seeded/mock audio and does not require video, so this is optional.

## 12. Search

Public guide behaviour:

- Global search across meetings and transcripts.
- Filters: host, participant, channel, date range.
- Can switch to AskFred for natural-language answers.
- Meeting search can be scoped to a Channel.
- Find/replace inside a single transcript.

Assignment requirement: meeting search/filter and transcript search. Meetly has both, plus global
search across titles, people, transcripts, summaries and topics.

## 13. Collaboration, comments and soundbites

Public guide behaviour:

- Timestamped comments and replies.
- Bookmarks for key moments.
- Soundbites: short shareable audio/video clips from transcript selections.
- Playlists.
- Sharing with participants, teammates, groups or password-protected links (plan-dependent).

Assignment bonus only calls for comments/highlights/soundbites. Meetly has highlights and comments,
but no soundbite clipping, replies/threads, bookmarks or sharing. These are optional.

## 14. Exports

Public guide behaviour:

- Transcripts: PDF, DOCX, SRT, CSV, JSON, MD.
- Summaries: DOCX, PDF, JSON, MD.
- Recording download.
- Account data export.
- Branding removal on paid plans.

Assignment bonus: transcript or summary export in PDF/Markdown/TXT. Meetly already exceeds this
with PDF meeting packets, TXT, VTT and Markdown.

## 15. Settings and account

Public guide behaviour:

- Personal settings, AI settings, summary defaults, language, recording modes, privacy, notifications,
  integrations, plan and AI credits.
- Workspace/team admin settings and permissions.
- Theme/branding and meeting-capture preferences.

Assignment requirement: profile/settings placeholders only. Meetly has a working settings page with
theme selection and honest workspace information, but no profile page or auth.

## 16. Integrations

Public product map: 100+ integrations across Zoom, Google Meet, Teams, Gmail, Outlook, Slack, Notion,
CRMs, project tools, ATSs, storage and automation. OAuth-backed integrations are outside the
assignment’s required scope; the assignment explicitly allows placeholders.

## 17. What is worth copying for Meetly

High value:

- Meetings library with date grouping, search/filters and clear row/card actions.
- Two-panel meeting detail with summary and transcript.
- Real seekable player synchronized with the transcript.
- In-transcript search and highlighting.
- AI summary, chapters, action items and AskFred.
- Notebook/Channels as visual organization, not a required backend domain.
- Upload entry point with supported formats and clear processing feedback.
- PDF/TXT/Markdown exports.
- Settings/profile placeholder and notifications/toasts.

Medium value:

- Transcript editing and speaker correction.
- Summary templates/customization.
- Upload drag/drop, language selection, progress/ETA.
- Comments, bookmarks and soundbites.
- Tasks feed across meetings.

Avoid for this assignment:

- Real meeting-bot joining and live capture.
- Real speech-to-text.
- Voice Agents and FredBots automation.
- OAuth integrations and CRM sync.
- Enterprise admin, SSO, permissions, private channels and sharing controls.
- Full analytics/conversation-intelligence suite.
- Mobile apps and 100+ language coverage.

## 18. Not publicly verified

The following were not verified because they require a logged-in/paid workspace, private data or
live calls:

- Exact bot-join and auto-join configuration flow.
- Live Assist behaviour during a real call.
- Private-channel/admin permission enforcement.
- Voice Agent call setup and outcomes.
- Exact AI Skills catalogue and billing behaviour.
- Exact soundbite editor/playlist/download UI.
- Real OAuth connection and CRM task creation.
- Exact paid-plan upload sizes and processing allowances.
- Any workspace-specific branding, security or audit-log screens.

Meetly should not claim to implement these.
