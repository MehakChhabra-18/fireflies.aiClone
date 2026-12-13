# Home UI Implementation Report

**Status: implemented and visually reviewed at 1917 × 877.**
The sidebar was not modified.

## Layout

The right-hand content column is now **759 px wide**, centered in the area remaining after the
sidebar. At 1917 × 877 the measured column starts at x = 758 (the specification’s x ≈ 706 is left
of the true centre of the main area; the task explicitly asks for the column to be centred in the
remaining area).

| Element | Measured result |
| --- | --- |
| Recap banner | 759 × 62 at y 111 |
| Greeting | y 247, 28 px / 500 |
| Composer | 759 × 135 at y 334 |
| Quick-action cards | 4 × 178 × 134 at y 507, gaps 15–16 px |
| Recent date heading | y 694 |
| Recent meeting row | 759 × 77 at y 720 |
| Onboarding pill | 181 × 48 at x 1712, y 717 |
| Help button | 58 × 58 at x 1835, y 779 |

## Header

- Control order is now Search → green **2** badge → **Free meetings** → **Upgrade** → divider →
  bell with red dot → **Capture**.
- The usage badge uses a dark-green surface with a green numeral.
- A thin divider separates Upgrade from the notification bell.
- The profile avatar is hidden on `/home` so the header ends at Capture, matching the reference.
  The profile menu remains available on every other route.
- Search, Upgrade, notifications and Capture keep their existing behaviour.

## Recap banner

- New `RecapBanner` component at the top of the content column.
- 759 × 62, dark blue/purple surface, pink “2026 Recap”, “View Recap” and arrow.
- The right-hand artwork is a local CSS gradient/glow treatment, not a copied proprietary asset.
- Clicking it shows an honest toast: “The 2026 Recap is a visual placeholder in this demo.”

## Greeting and composer

- Greeting is centered at y 247 with a compact 28 px / 500 style.
- Composer is 759 × 135, `#181818`, 16 px radius, subtle `#2a2a2a` border, 16 px placeholder.
- Toolbar order is **Plus → Layers → spacer → Microphone → Send**.
- Plus opens the existing real menu: upload recording, paste transcript, create meeting, schedule.
- Layers shows an honest “additional composer tools are not available” toast.
- Microphone opens the real recording import flow.
- Send is disabled when empty or submitting and routes to the New Chat workspace at `/chat` with the
  typed question.
- The previous Auto scope selector was removed from Home to match the reference; the separate AskFred
  page at `/askfred` still owns meeting-scope selection.

## Quick-action cards

- Four equal cards: Daily Brief, Meeting Prep, Tasks, Recent meetings.
- 178 × 134, 16 px radius, `#181818`, subtle border, 34 px gradient icon tile.
- Subtitles use actual data:
  - Daily Brief: “1 meeting” when a latest meeting exists, otherwise “No brief yet”.
  - Meeting Prep: “No upcoming meetings” (honest empty state; no calendar integration).
  - Tasks: “Your action items”.
  - Recent meetings: real meeting count from the API.
- Each card routes to its existing page.

## Recent meetings

- The old “Recent meetings / View all” header was replaced with real date groups.
- The first group heading is the actual date label (“Today”, “Yesterday”, or a short date).
- Rows are 759 × 77 with a 39 px blue avatar, 15.5 px title, 12.5 px metadata and a real recording
  indicator when the meeting has audio.
- Metadata uses the real meeting date/time, e.g. “Wed, Dec 9, 10:00 AM”.
- Clicking a row opens the correct meeting detail.
- Loading, empty and error/retry states are preserved.

## Floating controls

- Onboarding pill is 181 × 48 with a real circular progress ring and the real checklist progress
  (currently **3/5**), not a hardcoded 1/7.
- Clicking opens the existing Get Started checklist.
- Help button is 58 px lavender with a dark circle-question icon and opens the existing Help modal.

## Landing page rename and hero person

- The public landing page pairs the supplied Fireflies F mark with the **fireflies.ai** wordmark.
  The browser title and all other app copy use **FireFlies AI Clone**.
- The hero uses the supplied complete **718 × 652 PNG** as one unmodified `<img>`
  (`frontend/public/landing/hero-complete.png`). The feature cards, magic-wand tile and prompt bar
  are part of the image; no separate HTML/CSS versions are rendered.
- The hero headline remains “Fireflies AI NoteTaker” to match the reference product name.

## Files changed

- `frontend/src/components/home/HomeView.tsx`
- `frontend/src/components/home/HomeRecentMeetings.tsx`
- `frontend/src/components/home/RecapBanner.tsx` (new)
- `frontend/src/components/layout/TopBar.tsx`
- `frontend/src/lib/format.ts`
- `frontend/src/components/landing/LandingPage.tsx`
- `frontend/src/components/landing/LandingFooter.tsx`
- `frontend/src/components/landing/LandingLogo.tsx` (new)
- `frontend/src/components/landing/LandingMockups.tsx`
- `frontend/src/app/page.tsx`
- `frontend/public/landing/hero-complete.png`

## Verification

- `npx tsc --noEmit` — pass
- `npm run lint` — pass
- `npm run build` — pass
- No console errors on `/home` or `/`.
- See `HOME_UI_VERIFICATION_REPORT.md` for the full test results.
