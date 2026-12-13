# Home UI Reference Audit

**Reference:** user-supplied Fireflies home screenshot.
**Specification viewport:** 1917 × 877 px.
**Actual reference capture:** `screenshots/home-reference.png`, 1917 × 863 px.
**Scope:** everything to the right of the two-part sidebar. The sidebar was not modified.

## Components inspected

- `frontend/src/components/layout/TopBar.tsx`
- `frontend/src/components/home/HomeView.tsx`
- `frontend/src/components/home/HomeRecentMeetings.tsx`
- `frontend/src/components/home/GetStartedModal.tsx`
- `frontend/src/components/home/HomeHelpModal.tsx`
- `frontend/src/hooks/useRecentMeetings.ts`
- `frontend/src/hooks/useChats.ts`
- `frontend/src/lib/format.ts`
- `frontend/src/app/globals.css`

## Pre-change state

| Area | Before |
| --- | --- |
| Header | Search, gray “2” badge, Free meetings, Upgrade, bell, Capture and a profile avatar. No divider before the bell. |
| Recap banner | Missing. |
| Content column | `max-w-[800px]`, centered in the main area. |
| Greeting | y ≈ 296, 29–30 px semibold. |
| Composer | 1042 px wide, ~118 px tall, purple-tinted border, Auto scope selector, no layers icon. |
| Quick cards | 140 px tall, ~239 px wide, 20 px gaps. |
| Recent meetings | “Recent meetings” heading + “View all →”, ~64 px rows, no date grouping. |
| Onboarding | 42 px pill with a dot and “Get started · 3/5”. |
| Help | 58 px lavender circle (already close to reference). |

## Gaps found against the reference

1. No recap banner at y ≈ 111.
2. Content column was ~1042 px instead of the reference’s 759 px.
3. Greeting, composer, cards and recent section sat 50–130 px lower than the reference.
4. Composer border, height, radius and toolbar order differed; the reference has plus + layers, then mic + send, with no Auto control.
5. Cards were wider and taller than the reference’s four 179 × 134 cards.
6. Recent meetings had no “Yesterday”/date-group heading and no 77 px reference row.
7. Onboarding pill lacked the circular progress ring and 181 × 48 geometry.
8. Header showed a profile avatar that is not in the reference, and the usage badge was gray rather than green.
9. The landing page still used the Meetly name and a different hero person; the user asked for **FireFlies AI Clone** and the same person as the supplied reference photo.

## Working interactions before the change

- Search modal.
- Upgrade toast placeholder.
- Notifications empty panel.
- Capture upload/import menu.
- Composer send to AskFred.
- Daily Brief / Meeting Prep / Tasks / Recent meetings card routes.
- Recent meeting row links.
- Get Started checklist modal.
- Help modal.

## Placeholders / limitations

- Upgrade is a local-demo toast.
- Meeting Prep has no calendar integration, so it shows an empty state.
- The “2 free meetings” allowance is a static demo-plan value.
- There is no recap feature; the banner needed an honest placeholder.
- The layers composer control has no implemented tool; it needed an honest placeholder or omission.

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
- `frontend/public/landing/hero-fireflies.jpg`, `video-call.jpg`

## Risks to existing functionality

- The app home moved from `/` to `/home` in the previous landing-page task; the sidebar Home/logo/New Chat links were already updated.
- Hiding the profile avatar only on `/home` preserves the menu elsewhere.
- Removing the Auto scope selector from the Home composer removes that shortcut, but the AskFred page still owns meeting-scope selection.
- The recap banner and layers control are labelled placeholders, not dead buttons.
