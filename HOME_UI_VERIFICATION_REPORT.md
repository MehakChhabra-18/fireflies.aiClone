# Home UI Verification Report

## Screenshot comparison

| Item | Path |
| --- | --- |
| Fireflies reference | `screenshots/home-reference.png` (1917 × 863) |
| FireFlies AI Clone home | `screenshots/home-meetly.png` (1917 × 877) |
| Side-by-side | `screenshots/home-comparison.png` |
| Right-hand crop comparison | `screenshots/home-crop-comparison.png` |
| Landing hero | `screenshots/landing-hero.png` |

The reference capture is 863 px high; the current capture is 877 px as requested. The comparison is
aligned at the top, with the reference padded to the same height. No numeric similarity score is
reported because the meeting row, card counts, recap artwork and date labels intentionally differ
(real FireFlies AI Clone data vs the reference examples).

## Measured geometry at 1917 × 877

| Element | Reference | FireFlies AI Clone | Result |
| --- | --- | --- | --- |
| Content column | 759 px | 759 px | match |
| Recap banner | y ≈ 111, 759 × 62 | y 111, 759 × 62 | match |
| Greeting | y ≈ 247 | y 247, 28 px | match |
| Composer | y ≈ 334, 759 × 135 | y 334, 759 × 135 | match |
| Cards | y ≈ 507, 4 × 179 × 134 | y 507, 4 × 178 × 134 | match |
| Card gaps | 14–16 px | 15–16 px | match |
| Recent heading | y ≈ 694 | y 694 | match |
| Recent row | y ≈ 720, 759 × 77 | y 720, 759 × 77 | match |
| Onboarding pill | 181 × 48 | 181 × 48 | match |
| Help button | 58 px | 58 px | match |
| Horizontal overflow | none | none | match |

The content column starts at x = 758. The specification’s x ≈ 706 is left of the true centre of the
main area (the sidebar is 357 px in the app). The task requires the column to be centred in the
remaining area, so x = 758 is intentional.

## Header verification

- Search → opens the existing search dialog.
- Green **2** usage badge and **Free meetings** label are visible.
- Upgrade → honest local-demo toast.
- Divider → visible before the bell.
- Bell → notifications panel with the existing empty state; red dot visible.
- Capture → existing upload/import menu; video icon and chevron visible.
- Profile avatar is hidden on `/home`; it remains on other routes.

## Functional results

| Test | Result |
| --- | --- |
| Recap banner click | Opens the labelled “2026 Recap is a visual placeholder” toast |
| Composer text input | Accepted |
| Send | Navigated to `/chat?q=What%20was%20decided%3F` |
| Empty send | Disabled |
| Plus menu | Opens real upload / paste / create / schedule options |
| Layers button | Honest “additional composer tools are not available” toast |
| Microphone | Navigated to `/meetings?import=1&mode=file` |
| Daily Brief card | `/daily-brief` |
| Meeting Prep card | `/meeting-prep` |
| Tasks card | `/tasks` |
| Recent meetings card | `/meetings` |
| Recent row | `/meetings/c434d40a-ab00-5f57-adf5-dc6fffb7610f` |
| Onboarding pill | Opens the Get Started checklist |
| Help button | Opens the Help modal |
| Search | Opens the search dialog |
| Upgrade | Shows the honest placeholder toast |
| Profile on Home | Correctly hidden |
| Console errors/warnings | none |

## Landing page verification

- Header logo wordmark reads **fireflies.ai**; browser title and app copy use **FireFlies AI Clone**.
- Browser title is **AI Meeting NoteTaker - FireFlies AI Clone**.
- Hero image is the supplied complete 718 × 652 PNG (`frontend/public/landing/hero-complete.png`),
  rendered at native size and scaled down proportionally on mobile; the feature cards and prompt bar
  are inside the image.
- Hero headline is **Fireflies AI NoteTaker**.
- Get Started → `/home`.
- The previous Next.js “URL data outside of Suspense” warning remains fixed in
  `src/app/meetings/page.tsx`; verified in the dev server.

## Build gates

- `npx tsc --noEmit` — pass
- `npm run lint` — pass
- `npm run build` — pass

## Verdict

**VISUALLY REVIEWED** at the requested viewport. The header, recap banner, greeting, composer,
four cards, date-grouped recent meeting row, onboarding pill and help button match the reference
geometry and hierarchy. Remaining differences are documented in `REMAINING_GAPS.md`.
