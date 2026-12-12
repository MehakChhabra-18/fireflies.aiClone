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
| Branding | Fireflies wordmark/assets | “Fireflies.ai Clone”/M mark | **Needs decision**: project is named Meetly |

### Rail observations

The supplied rail crop established the exact order and spacing:

- Logo
- Home
- Video/Meetings
- Robot
- Calendar-plus
- Sparkle
- divider
- Waveform
- Briefcase
- divider
- Lightning with green status dot
- bottom: person-plus, download, layers, settings, smile

Meetly now uses custom icons for the first eight and tuned 54px rhythm. The rail matches the supplied
crop closely. Active state uses a taller rounded highlight, as in the crop.

## 2. Home

**Reference findings**

- Dark shell, centered “How can I help you today?” prompt.
- Wide composer with plus/layers, Auto model selector, mic and purple send.
- Four quick-action cards: Daily Brief, Connect Notion, Get mobile app, Upload recording.
- Bottom-right onboarding pill and help bubble.
- Fireflies sometimes shows a trial banner; it is not essential.

**Current Meetly**

- Home is a close match: centered prompt, 800px composer, four quick cards, onboarding/help buttons.
- Uses the Fireflies-style rail and top bar.
- Functional prompt → AskFred; upload card → import; Notion → integrations.

**Gaps / changes**

- Optional: trial/onboarding banner if the reference state is required.
- Optional: connect-card icons/labels if the UX should mirror Fireflies more literally.
- Not required: all Fireflies home shortcuts/products.

## 3. Meetings library

**Reference findings**

- Meetings are organized by Channels: My Meetings, All Meetings, Voice Agent Meetings, Uploads,
  plus custom channels.
- Cards/rows are grouped by date with title, host, time, participants and quick actions.
- Search/filter by host, participant, channel and date range; AskFred panel can scope to a channel.
- Hovering exposes Details, Rename, Move/Delete; bulk select supports Move/Delete.

**Current Meetly**

- A polished single table: meeting title, date/time, participant avatars, duration and status.
- Search by title, participant filter, topic filter, custom date range, recency sort, load more.
- Context menu supports edit/delete; clicking opens the detail page.
- It satisfies the assignment but is less “channel-first” than the recent Fireflies library.

**Gaps / changes**

- P1 UI: group rows by date and add a channel/date context header to feel closer to Fireflies.
- Optional: channel-filter UI. Current channels are a local visual demo on `/notebook/uploads`, not
  a real meeting channel backend.
- P1: add a profile/settings placeholder in the top bar (assignment requirement).
- Do not add bulk move/private channels without a real channel backend.

## 4. Meeting detail / Notepad

**Reference findings**

- Two-panel layout: summary left, transcript right.
- Header with title, metadata, participants and actions.
- Player/video above or beside the transcript, timestamp synchronization, search edits.
- Summary has overview, notes, chapters, action items and copy/share.
- AskFred side chat, comments, bookmarks, soundbites.

**Current Meetly**

- Two-column summary/transcript layout under a player.
- Speaker-labelled transcript, search/highlight, active-turn sync, click-to-seek.
- Summary overview, decisions, next steps, action items and chapters.
- Add to Notebook, exports, edit/delete.
- Comments/highlights and per-segment notebook links.

**Gaps / changes**

- The current header is action-heavy; Fireflies is slightly quieter. Minor P1 polish only.
- Optional: inline AskFred side panel on the meeting page (current AskFred is its own route).
- Optional: soundbites/bookmarks. Not required.
- Optional: transcript edit/replace. Not explicit in the assignment.

## 5. Notebook / Uploads

**Reference findings**

- Channel sidebar with Search channels, My/All/Voice Agent Meetings, Uploads, All channels.
- Uploads view with drop zone, Browse Files, supported formats, upload progress/ETA and language.
- Right AskFred panel with Slack/Gmail connect prompt and suggested prompts.
- Active Uploads row with `NEW`.
- Custom channels and channel management.

**Current Meetly**

- `/notebook` is a persistent Notes workspace (not the Fireflies channel list).
- `/notebook/uploads` implements the channel sidebar, active Uploads, local channel creation,
  skeleton upload area, Import modal and inline Ask Fred panel.
- The visual shell is close; channel data is browser-local and uploads only MP3/WAV.
- Latest reference has a dotted drop zone and upload queue/progress; current page uses skeleton rows
  and a button/modal.

**Gaps / changes**

- P1 UI: replace skeleton/button with a real dotted drop zone and Browse Files state.
- P2: real upload queue/progress, language selector, supported-format link.
- Not required: private channels, voice-agent meetings, channel move/bulk actions.
- Note the duplication: Fireflies calls this section Meetings/Notebook; Meetly has both a Notes page
  and an Uploads/channel page. Keep the assignment’s Notes module; treat channels as visual support.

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

### Still optional

- Upload progress/ETA/language selector.
- Inline AskFred on meeting detail.
- Soundbite/bookmark UI.
- Fully backend-persisted channels and cross-meeting task feed.

### P3 - do not add

- Live bot, real STT, voice agents, OAuth, analytics, team permissions, billing, mobile app, 100+
  language UI, enterprise admin.
