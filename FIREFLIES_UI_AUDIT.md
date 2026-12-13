# Fireflies UI Audit

Audit date: 12 December 2026  
Reference: public Fireflies.ai pages, public Knowledge Base screenshots/GIFs and the supplied product
screenshots. No login or paid UI was accessed. Proprietary logos/assets are not copied; Meetly keeps
its own mark and brand.

This document covers **visual and interaction fidelity**. Functional scope is governed separately by
`ASSIGNMENT_REQUIREMENTS.md`.

## 1. Cross-cutting visual language

| Area | Fireflies reference | Current Meetly | Fidelity |
| --- | --- | --- | --- |
| Theme | Near-black canvas, charcoal panels, purple accent, white/grey type | Same token family; dark/light theme | High |
| Icon rail | Narrow fixed rail, circular/rounded icon buttons, custom line icons | 60px rail with custom SVG icons and active box | High |
| Workspace sidebar | Wide column with channels/navigation, muted labels and purple active row | 332px sidebar with assistant navigation, local channels on uploads | Medium-high |
| Top bar | Search, plan/quota, Upgrade, notifications, Capture | Same ordering and styling | High |
| Typography | Compact sans-serif; 13–16px UI text; semibold headings | Geist/UI sans; 12–24px scale | High |
| Surfaces | Layered dark panels, 1px subtle borders, low shadows | Reused `surface/elevated/line` tokens | High |
| Rounded corners | 8–12px cards/buttons; pill/segmented controls | 8–12px consistent | High |
| Iconography | Thin custom line icons | Custom rail SVGs plus Lucide UI icons | High on rail, medium elsewhere |
| Motion | Minimal popovers/slide-ins | Minimal `app-pop`/`app-slide-in` | High |
| Branding | Fireflies wordmark/assets | Meetly M mark and wordmark | Meetly branding preserved |

### Rail observations

The supplied rail crop established the exact order and spacing:

- Logo
- Home
- Video/Meetings
- Robot
- Calendar-plus
- Sparkle
- divider
- Bar-chart/Analytics
- Briefcase/Voice Agents
- divider
- Lightning/Notebook with green status dot
- bottom: person-plus (Invite), download (Downloads), layers (Integrations), settings, smile (theme)

The shell parity pass measured the rail against the 1918×912 reference crop:

- 60px rail; 32px logo at 16px from the top.
- Top group starts at 54px; 44px hit targets with a 5px rhythm (49px centres).
- Divider lines sit inside the 5px gap, so the icon rhythm stays 49px.
- Bottom group is 49px apart with 50px bottom padding; the last smile centre lands at 840px.
- Active state is a 44px rounded highlight; inactive icons are muted, hover raises contrast.
- Analytics uses the three-bar icon; Notebook keeps the green status dot.

The workspace and channel columns are 332px wide; both scroll independently. The workspace sidebar
now renders every stored chat and scrolls rather than truncating at eight.

## 2. Home

**Reference findings**

- New Fireflies Home (the current rollout) is AskFred-centric: a centered “How can I help you today?”
  prompt, a wide composer with plus/Auto/mic/send, and suggestion cards that change with setup
  (for example Connect Outlook, Link your CRM, Get desktop app, Upload recording).
- The older Welcome screen adds Recent/Upcoming/AI Feed tabs, a Getting Started view and a Personal
  Assistant banner; after the first meeting it surfaces recent meetings and AI output.
- Global Search, Notifications, Capture and the Get Started checklist are reachable from Home.

**Current Meetly**

- Centered prompt with an 800px composer matching the supplied Home screenshot.
- The plus is a real menu: Upload a recording, Paste a transcript, Create a meeting, Schedule a
  meeting. The mic opens the recording import flow; Send asks Fred.
- Auto is a real scope selector: all meetings, or the latest meeting. The latest choice passes a
  `meetingId` to AskFred and preselects that meeting.
- Four quick cards: Daily Brief (latest meeting), Meeting Prep (no upcoming meetings), Tasks (action
  items) and Recent meetings (real library total). All navigate to working routes.
- Recent meetings are loaded from `GET /api/meetings?limit=4&sort=newest` and show title, date,
  duration, participant count and non-processed status. Rows link to `/meetings/{id}`.
- Loading skeletons, empty state with an import CTA, error state with Retry, and a “Showing 4 of N”
  footer are implemented and verified.
- Get started opens a real 5-step checklist (meeting, recording, Ask Fred, channel, integration) with
  progress computed from backend and local state. Help opens shortcuts and real links.

**Gaps / changes**

- Fireflies’ suggestion cards are account-dependent; Meetly uses real Meetly actions instead of
  unavailable Outlook/CRM/desktop-app cards.
- No trial banner; Meeting Prep shows “No upcoming meetings” because no calendar is connected.
- Not required: a separate Upcoming/AI Feed tab set; recent meetings and AI output remain on their
  own working pages.

## 3. Meetings library

**Reference findings**

- Meetings are organized by Channels: My Meetings, All Meetings, Voice Agent Meetings, Uploads,
  plus custom channels.
- Cards/rows are grouped by date with title, host, time, participants and quick actions.
- Search/filter by host, participant, channel and date range; AskFred panel can scope to a channel.
- Hovering exposes Details, Rename, Move/Delete; bulk select supports Move/Delete.

**Current Meetly**

- Channel sidebar (My Meetings, All Meetings, Voice Agent Meetings, Uploads, custom channels) plus a
  date-grouped meeting list with title, date/time, duration, participant names and status.
- The library toolbar is always visible: debounced title search, participant filter, topic filter,
  date range, newest/oldest sort, clear and a New meeting action. Filters combine in one API query.
- Filter state is written to the URL (`q`, `participant`, `topic`, `start`, `end`, `sort`) and read
  back on load, so filtered views survive refresh and meeting-detail navigation.
- Pagination: six rows per request, “Showing X of Y meetings”, Load more and an end-of-list message.
- Row hover reveals Edit/Delete; the row itself opens `/meetings/{id}`. Create/edit/delete use the
  existing forms and confirmation dialog with success/error toasts.
- Loading skeletons, a no-meetings state with New meeting, a no-matches state with Clear filters and
  an API error state with Retry are implemented and verified.

**Gaps / changes**

- The previous Hosted by me / Shared with me segmented control was removed because the single-user
  backend has no sharing scope; the channel sidebar provides My/All/Voice scope instead.
- No bulk select/move; the assignment does not require bulk channel moves.
- Feedback per date group was removed because no feedback backend exists.

## 4. Meeting detail / Notepad

**Reference findings**

- Notepad two-panel layout: AI summary/notes on the left, transcript on the right, each expandable.
- Header with title, date/time, duration, participants and meeting actions.
- Player/video with transcript synchronization, search/edit, comments and highlights.
- Summary has overview, notes, chapters, action items and AskFred; action items can open AskFred.
- AskFred is built into the Notepad with suggested questions and AI Skill pills.
- Related notes, comments, bookmarks and soundbites live in the collapsible tool rail.

**Current Meetly**

- Header with back link, title, date/time, duration, status, participant avatars/roles, description and
  a compact action set: Ask Fred, Export and More (Related notes, Add to Notebook, Edit, Delete).
- Ask Fred opens `/askfred?meetingId=…`; the full AskFred page preselects the meeting and answers
  from that meeting context.
- Related notes opens `/notebook?meetingId=…`; the Notebook page shows a “Notes linked to this
  meeting” chip and filters notes by the actual `meeting_id` relationship.
- Both/Summary/Transcript switcher expands the summary or transcript to full width while keeping the
  two-panel default. The switcher shows segment count and summary readiness.
- Real audio player; transport controls are disabled when no recording is attached, with
  attach/replace/remove recording, speed/volume and transcript synchronization.
- Summary panel: seeded/AI status, overview, key points, decisions, next steps, action items and
  topics/chapters; evidence-quoted AI output, chapter timestamps snapped to real transcript turns,
  loading skeleton, quota notice and preserved summaries on failed regeneration.
- Transcript panel: speaker labels, search, active-turn sync, highlight/comment annotations and
  per-segment notebook links.
- Missing summary, missing recording, empty transcript, empty action items and empty chapters all
  render honest empty states. The AMI demo shows real audio with no summary.

**Gaps / changes**

- The audio player sits above the two panels; Fireflies places a slim player bar at the bottom. The
  controls and data are equivalent.
- AskFred is a meeting-scoped full route rather than an inline Notepad side panel.
- Optional: soundbites, bookmarks and transcript edit/replace. Not required by the assignment.

## 5. Notebook / Uploads

**Reference findings**

- Channel sidebar with Search channels, My/All/Voice Agent Meetings, Uploads, All channels.
- Uploads view with drop zone, Browse Files, supported formats, upload progress/ETA and language.
- Right AskFred panel with Slack/Gmail connect prompt and suggested prompts.
- Active Uploads row with `NEW`.
- Custom channels and channel management.

**Current Meetly**

- `/notebook` is a persistent Notes workspace (not the Fireflies channel list).
- `/meetings` now uses the channel layout: My Meetings / All Meetings / Voice Agent Meetings /
  Uploads, date-grouped meeting cards, filters and the shared Ask Fred side panel.
- `/notebook/uploads` implements the channel sidebar, active Uploads, local channel creation,
  real dotted drop zone, My Uploads list from backend audio and the shared Ask Fred panel.
- Create Channel modal supports a Make Private toggle and private channels render a lock.
- The visual shell is close; channel data is browser-local and uploads only MP3/WAV.
- Latest reference has a dotted drop zone and upload queue/progress; current page uses a real drop
  zone and upload modal without a persistent progress queue.

**Gaps / changes**

- P1 UI: replace skeleton/button with a real dotted drop zone and Browse Files state. Done.
- P2: real upload queue/progress, language selector, supported-format link.
- Local-only: private channels and voice-agent meetings are visual demos.
- Note the duplication: Fireflies calls this section Meetings/Notebook; Meetly has both a Notes page
  and an Uploads/channel page. Keep the assignment’s Notes module; treat channels as visual support.

## 5b. Bots, AI Skills and Voice Agents

**Reference findings**

- Bots: narrow Bots column with New bot, search/filter, empty state and Templates footer; main
  workspace with Fred greeting, role chips, suggestion skeleton and composer; two-step Create Bot
  wizard with color/background/outfit/name and a live bot preview.
- AI Skills: “Meet AI Skills” banner, Discover / Active Skills / Feed tabs, category filter, skill
  list with enable toggles and a detail panel with Enable/Try Skill/Edit plus a Slack connect strip.
- Voice Agents: Discover / My Voice Agents tabs, gradient hero with Try It Live / Watch Demo and a
  live-call preview, voice-cloning banner, setup heading and Custom Agent CTA, then a two-column
  grid of agent cards (Screening Interview, Discovery Call, Progress Check-In, User Testimonial,
  Performance Review, User Research, Customer Support) each with a coloured logo tile, description
  and Set-Up button.

**Current Meetly**

- `/bots` renders the Bots sidebar, local bot list, empty state, Fred workspace and the two-step
  Create Bot wizard. Created bots persist in browser localStorage (`meetly-bots`). The composer now
  sends real questions to the AskFred backend and renders the grounded answer in the conversation.
- `/ai-skills` renders the banner, working tabs, skill list/detail, enable toggles and the Slack
  strip. Enabling a skill is a local UI toggle; Create Skill/Try Skill/Edit are clearly labelled
  local demos.
- `/voice-agents` clones the reference layout: gradient hero with credits chip, Try It Live / Watch
  Demo, Acme call preview, speech bubble, mic/settings/end-call pill and carousel dots; voice-cloning
  banner; setup heading with Custom Agent; and the full two-column agent-card grid with Set-Up
  actions. My Voice Agents keeps the empty state.
- Rail and workspace mappings expose Bots, AI Skills, Voice Agents, Downloads and Invite; the
  Notebook rail item opens `/notebook/uploads` and the Meetings rail item opens `/meetings`.
- `/downloads` lists meetings with real PDF packet exports and links to each meeting. The rail
  Invite button opens a validated local invite dialog.

**Gaps / changes**

- Not required: real skill runs, live voice agents or voice cloning. Agent Set-Up is a labelled
  local demo.
- Bots chat uses the real AskFred backend (with its local extractive fallback when Gemini is
  unavailable); bot creation, skill toggles and agent actions stay browser-local.

## 6. AskFred

**Reference findings**

- Meeting-specific and global AskFred.
- Suggested prompts, context chips, chat history, follow-ups.
- Side-panel and full-workspace variants.

**Current Meetly**

- Full AskFred workspace with meeting/all scope, grounded citations, suggestions, errors and
  browser-persisted chat list in the sidebar.
- Inline AskFred panel on Uploads.
- No web search/connectors/visualizations (not required).

**Gaps / changes**

- P0/P1 risk: live Gemini quota can make answers return 502.
- Optional: add a clear “AI unavailable / seeded data” state or local fallback.
- Do not add global connectors/web search.

## 7. Tasks

**Reference findings**

- Tasks feed grouped by date, My/All tabs, created-date grouping, new task, assignment and
  completion.
- Connection banner to send tasks to work apps.
- Bottom prompt bar with suggestions.

**Current Meetly**

- Task Manager page matches the reference pattern closely: title pill, My/All tabs, group-by
  dropdown, New task, connection banner, dated groups and prompt bar.
- Uses real meeting action items plus browser-local personal tasks.

**Gaps / changes**

- Optional: assignment/assignee dropdowns for personal tasks; move local tasks to SQLite.
- Not required: full cross-meeting task feed, external task sync.

## 8. Settings

**Reference findings**

- Personal/workspace AI settings, summary defaults, capture, privacy, notifications, integrations,
  plan/billing.

**Current Meetly**

- Working Dark/Light/System theme, single-user workspace information and capture/transcription
  limitations.
- No real account/profile settings.

**Gaps / changes**

- P1: add the required profile/settings placeholder in the top bar.
- Do not add billing, admin, AI credit or workspace permission controls.

## 9. Integrations

**Reference findings**

- 100+ integrations with OAuth connection flows and sync destinations.

**Current Meetly**

- Local connection cards/toggles for Slack, Gmail, Calendar, Notion, Outlook and task apps.
- Honest that no OAuth or external data is accessed.

**Gaps / changes**

- Assignment allows placeholders. Keep the local toggles; do not add OAuth.

## 10. Analytics

**Reference findings**

- Talk time, sentiment, topics, trends and team analytics.

**Current Meetly**

- Honest placeholder page.

**Gaps / changes**

- Not required. Do not implement.

## 11. Responsive behavior

- Desktop: fixed rail + workspace sidebar + top bar; content scrolls independently.
- Mobile: drawer with rail + workspace/sidebar; top bar menu and compact upload page.
- Current pages tested at 1920×944 and 1000×700; no horizontal overflow observed on the audited
  screens.
- Recommended final pass: 390px mobile for meetings/detail/notebook/AskFred; keyboard/focus checks;
  modal scroll behavior.

## 12. Visual changes worth doing

### Completed in the final pass

1. Top-bar profile/settings placeholder.
2. Meetly branding aligned across UI, metadata, PDFs, package and README.
3. Meetings list grouped by date with clear date headers and counts.
4. Upload skeleton replaced by a real drop zone + Browse Files flow wired to the import modal.
5. Meetings rail navigation corrected; Uploads remains under the Notebook icon.
6. Local extractive AI fallback with visible `Local fallback` labels.
7. Channel-style Meetings layout with date groups, filters and shared Ask Fred panel.
8. Bots workspace, redesigned bot avatar, Create Bot wizard and real AskFred chat replies.
9. AI Skills page with Discover / Active Skills / Feed tabs and skill toggles.
10. Voice Agents page cloned to the reference hero, cloning banner, setup heading and full agent-card
    grid with Set-Up actions.
11. Create Channel modal with Make Private and locked private-channel rows.
12. Downloads page with real PDF packet exports and per-meeting links.
13. Rail Invite dialog, bar-chart Analytics icon and Notebook status dot.
14. 390px mobile pass for Bots, AI Skills and Voice Agents; fixed flex-shrink clipping and overlaps.
15. Shell parity pass: rail geometry measured to the 1918×912 reference (60px rail, 44px targets,
    5px rhythm, 49px centres, dividers inside the gap, 50px bottom padding).
16. Sidebar scrolling: workspace, channels and Bots columns scroll independently; all stored chats
    render instead of truncating at eight.
17. Top-bar interactions verified: notifications popover, Capture menu (upload opens the import
    modal), profile menu (Settings route), search modal and Ctrl/Cmd+K.
18. Mobile drawer verified at 390×844: opens from the menu button, closes on Escape and outside
    click, keeps the rail and workspace column intact.
19. Home dashboard pass: real recent-meetings list with skeleton/empty/error/populated states, real
    counts, plus menu (upload/paste/create/schedule), Auto all/latest AskFred scope, working mic
    import, Get Started checklist with computed progress, and a Help modal with shortcuts/links.
20. Meetings library pass: always-visible debounced search, participant/topic/date filters, newest/
    oldest sort, URL-synced filter state, six-row pagination with counts, participant names and
    status in rows, row-to-detail links, create/edit/delete with toasts, and verified loading,
    empty, no-match and API-error states.
21. Meeting detail pass: compact Ask Fred/Export/More header, meeting-scoped AskFred, related notes
    via an actual `meeting_id` Notebook filter, Both/Summary/Transcript switcher, player with missing
    recording state, summary/action items/chapters, transcript annotations, and verified missing
    summary/transcript/audio states on a temporary meeting and the AMI audio demo.
22. Recording/player pass: removed the no-audio timer simulation and disabled transport controls
    without a recording; added MIME validation and interrupted-upload cleanup; verified a 19.2 MB WAV
    upload, byte-identical streaming, range requests, eight concurrent range requests, seek/speed/
    volume/play, transcript synchronization, oversize 413, and specific missing/corrupt errors.
23. Interactive transcript pass: speaker filter, search match navigation and highlighting, active
    segment styling with real audio sync, auto-scroll to active/matches, memoized rows, content
    visibility and 120-row incremental rendering. Verified a 500-segment imported transcript,
    a 120-row initial render, search expansion to the target match, speaker filtering and timestamp
    sync on the AMI audio.
24. AI summary pass: added key points and the Fireflies summary hierarchy, evidence quotes verified
    against the transcript, exact-participant assignee resolution, chapter timestamps snapped to real
    turns, quota/failure preservation of existing summaries, a labelled local extractive fallback,
    loading skeleton, error/notice states and key points in Notebook/export output. Verified live
    Gemini generation on a 32-turn meeting, a 300-turn offline transcript, malformed responses,
    invented claims, unknown assignees, fabricated timestamps, quota fallback, regeneration
    idempotency and preserved summaries after failed regeneration.

### Still optional

- Upload progress/ETA/language selector.
- Inline AskFred on meeting detail.
- Soundbite/bookmark UI.
- Fully backend-persisted channels and cross-meeting task feed.

### P3 - do not add

- Live bot, real STT, voice agents, OAuth, analytics, team permissions, billing, mobile app, 100+
  language UI, enterprise admin.
