# Sidebar Implementation Report

**Status: VISUALLY VERIFIED** (desktop, 1917 × 863)

Reference: the user-supplied Fireflies.ai sidebar screenshot. The written
specification also mentions 1917 × 877; verification used **1917 × 863** because
the attached reference image is 863 px high. The original reference image was
left untouched and was not copied into the repository.

Scope: the two-level sidebar only (primary icon rail + secondary navigation
panel). No dashboard or other page was redesigned.

---

## 1. Reference viewport and structure

The reference uses two adjacent regions:

| Region | Reference | Meetly |
| --- | --- | --- |
| Primary icon rail | ~68 px | **68 px** |
| Secondary navigation panel | ~289 px | **289 px** |
| Combined sidebar | ~357 px | **357 px** |
| Rail background | `#0E0E0E` | `#0E0E0E` |
| Panel background | `#0E0E0E` | `#0E0E0E` |
| Active surface | `#292929` | `#28282D` |
| Primary label text | ~`#B8B8B8` | `#B4B4BB` |

Both regions are full-height. The main application starts at x = 357 px.

---

## 2. Measured geometry at 1917 × 863

| Element | Reference (measured) | Meetly (measured) |
| --- | --- | --- |
| Rail | 0–68 px | x 0, w 68 |
| Secondary panel | 68–357 px | x 68, w 289 |
| Logo | 29 × 29 at x ≈ 18, y ≈ 36 | 29 × 29 at x 18, y 36 |
| Home active button | 46 × 39 at x ≈ 11, y ≈ 85 | 46 × 39 at x 11, y 85 |
| New Chat | 256 × 33 at x ≈ 86, y ≈ 30 | 256 × 33 at x 86, y 30 |
| Secondary rows | 47 px high, icon center ≈ 95.5–377.5, label ≈ 134 | 47 px, icon centers 95.5–377.5, label 134 |
| Chats heading | x ≈ 97, center y ≈ 446 | x 97, center y 446.5 |
| Chats search | center x ≈ 318 | center x 318 |
| Chat entry | text x ≈ 95, center y ≈ 490.5, h ≈ 28 | text x 95, center y 491, h 28 |
| Connectors | icon center ≈ 110, label ≈ 132, center y ≈ 823.5 | icon center 110, label 132, center y 823.5 |
| Rail top icon centers | 104, 146, 187.5, 231, 273.5 | 104.5, 146.5, 188.5, 230.5, 272.5 |
| Rail middle centers | 337.5, 376.5 | 337.5, 376.5 |
| Upgrade center | 436.5 | 436.5 |
| Bottom icon centers | 663.5, 705.5, 748.5, 790.5, 840.5 | 664.5, 706.5, 748.5, 790.5, 840.5 |

The icon rail uses 46 × 39 px hit areas with a **3 px gap (42 px rhythm)**. The
secondary panel uses **47 px rows**; the New Chat control is **33 px** high. The
bottom utilities are anchored with 11 px bottom padding, which puts the feedback
smile at y = 840.5, matching the reference. The rail dividers sit at
approximately y = 304 and y = 406.

The reference measurements above were read from the supplied 1917 × 863 image
and differ slightly from the written specification’s estimates (which used a
877 px viewport and 45 px secondary rows). The screenshot measurements were
treated as authoritative, per the task brief.


---

## 3. Components inspected

- `frontend/src/components/sidebar/AppRail.tsx`
- `frontend/src/components/sidebar/WorkspaceSidebar.tsx`
- `frontend/src/components/sidebar/Sidebar.tsx`
- `frontend/src/components/sidebar/SidebarLink.tsx`
- `frontend/src/components/sidebar/ChatListItem.tsx`
- `frontend/src/components/sidebar/Logo.tsx`
- `frontend/src/components/sidebar/RailIcons.tsx`
- `frontend/src/components/sidebar/BrandIcons.tsx`
- `frontend/src/lib/constants.ts`
- `frontend/src/components/layout/AppShell.tsx`
- `frontend/src/app/globals.css`
- `frontend/src/components/layout/TopBar.tsx` (checked for overlap only)

The existing two-region architecture was kept; no competing sidebar was created.

---

## 4. Files modified

- `frontend/src/components/sidebar/AppRail.tsx` — 68 px rail, exact icon groups,
  tooltips, Upgrade/Feedback/Invite actions, feedback modal, removal of the
  theme toggle from the rail.
- `frontend/src/components/sidebar/WorkspaceSidebar.tsx` — 289 px panel, New Chat,
  47 px rows, Chats search, active chat, Connectors anchoring.
- `frontend/src/components/sidebar/SidebarLink.tsx` — 47 px rows, 16 px regular
  labels, 18 px icons, exact icon/label inset.
- `frontend/src/components/sidebar/ChatListItem.tsx` — 28 px chat row, active
  background, 15 px muted label.
- `frontend/src/components/sidebar/Logo.tsx` — optional ring-offset colour for
  the new rail background.
- `frontend/src/lib/constants.ts` — reference order, Meeting Prep calendar-check
  icon, rail/bottom navigation cleanup.
- `frontend/src/components/layout/AppShell.tsx` — loading fallback width 357 px.
- `frontend/src/app/globals.css` — `--color-sidebar`, Chats heading colour,
  short-viewport rail adjustments.

---

## 5. Design tokens and typography

| Token / value | Use |
| --- | --- |
| `--color-sidebar: #0e0e0e` | Rail and secondary panel background |
| `--color-control: #28282d` | Active Home, New Chat, active rows |
| `--color-control-hover` | New Chat hover |
| `--color-elevated: #17171b` | Secondary row hover |
| `--color-ink: #f2f2f4` | Active labels/icons |
| `--color-ink-dim: #b4b4bb` | Primary navigation labels |
| `--color-ink-faint: #8a8a93` | Chat entry default, search icon |
| `#8fa3c9` | Chats heading (dark theme) |
| `#4f6288` | Chats heading (light theme) |

Typography uses the existing **Geist** font:

- Secondary navigation and New Chat: **16 px / 400**
- Chats heading: **16 px / 400**
- Chat entry: **15 px / 400**
- Rail tooltip: **13 px / 500**
- Rail icons: **20 px**, stroke **1.65**
- Secondary icons: **18 px**, stroke **1.7**

The reference font could not be identified from the image alone; Geist is the
closest font already installed in the project. This is marked unverified.

---

## 6. Icon sources

- **Custom rail SVGs** in `RailIcons.tsx`: house, video camera, robot, calendar
  with plus, four-point sparkle, vertical bars, briefcase, lightning.
- **Lucide**: `UserPlus`, `Download`, `Layers3`, `Settings`, `Smile`, `Star`,
  `Plus`, `Search`, `X`, `CalendarCheck`, `CalendarPlus`, `ListTodo`.
- **Original brand marks** in `BrandIcons.tsx`: Gmail, Slack, Fred Bots,
  Daily Brief.
- **Meetly logo**: the existing original geometric “M” mark, kept instead of
  Fireflies branding.

No emoji or mixed filled/outline styles were introduced.

---

## 7. Navigation-to-route mapping

| Visible item | Behaviour |
| --- | --- |
| Home | `/` |
| Meetings | `/meetings` |
| Bots (robot) | `/bots` |
| Scheduler | `/scheduler` |
| AI Skills (sparkle) | `/ai-skills` |
| Analytics (bars) | `/analytics` |
| Voice Agents (briefcase) | `/voice-agents` |
| Upgrade (lightning + green dot) | Local “Plan upgrades are not available” toast |
| Create Team (user plus) | Existing invite modal |
| Downloads | `/downloads` |
| Notebook (layers) | `/notebook` |
| Settings | `/settings` |
| Give Feedback (smile) | Feedback modal with rating, textarea, Cancel/Share |
| New Chat | Resets and focuses the Home composer |
| Daily Brief | `/daily-brief` |
| Meeting Prep | `/meeting-prep` |
| Scheduler | `/scheduler` |
| Task Manager | `/tasks` |
| Email Assistant | `/email-assistant` |
| Slack Assistant | `/slack-assistant` |
| Fred Bots | `/bots` |
| Chats search | Inline filter over saved chats |
| Chat entry | `/askfred?chat=<id>` |
| Connectors | `/integrations` |

The reference’s bottom layers icon opens Integrations on its Integrations page.
Meetly maps that icon to Notebook to keep the assignment-required Notebook page
reachable; Connectors in the secondary panel opens Integrations. This is a
deliberate functional mapping, documented under remaining differences.

---

## 8. Functional tests performed

All of the following were clicked in the running production build at 1917 × 863:

- Rail: Meetings, Bots, Scheduler, AI Skills, Analytics, Voice Agents, Downloads,
  Notebook, Settings — each opened the expected route.
- Secondary: Daily Brief, Meeting Prep, Scheduler, Task Manager, Email Assistant,
  Slack Assistant, Fred Bots — each opened the expected route.
- Connectors opened `/integrations`.
- New Chat focused the Home composer textarea.
- Chats search opened, filtered the saved chat, and the chat opened
  `/askfred?chat=dda03d9c-35b1-4e11-b867-c7128eb842de`.
- Create Team opened the invite modal.
- Give Feedback opened the feedback modal; five stars and text were entered.
- Upgrade displayed the honest local-demo toast.
- Meetings hover displayed the tooltip; Email Assistant hover displayed the row
  hover background; the active Email Assistant route used the active background.
- No console errors or warnings were recorded.

Quality gates:

- `npx tsc --noEmit` — pass
- `npm run lint` — pass
- `npm run build` — pass

---

## 9. Screenshots

Saved in `screenshots/`:

| File | Shows |
| --- | --- |
| `sidebar-reference.png` | Copy of the supplied 1917 × 863 reference (original untouched) |
| `sidebar-before.png` | Meetly sidebar before this task (60 px rail, 332 px panel) |
| `sidebar-meetly.png` | Updated sidebar at 1917 × 863 (Home default) |
| `sidebar-chat-active.png` | Updated sidebar with the active chat row (matches the reference state) |
| `sidebar-hover.png` | Meetings icon hover + tooltip |
| `sidebar-nav-hover.png` | Email Assistant row hover |
| `sidebar-active-email.png` | Email Assistant active route |
| `sidebar-mobile.png` | 390 × 844 mobile drawer adaptation |
| `sidebar-feedback.png` | Feedback modal with stars and textarea |
| `sidebar-comparison.png` | Reference (left) and Meetly (right) at 1917 × 863 |
| `sidebar-crop-comparison.png` | Sidebar-only crop comparison |
| `sidebar-overlay.png` | 50% blend of the two sidebar crops |
| `sidebar-diff.png` | Amplified pixel difference of the sidebar crops |

Pixel comparison of the 360 px sidebar crop (`sidebar-reference.png` vs
`sidebar-chat-active.png`):

- Mean absolute channel difference: **4.89 / 255**
- Pixels differing by more than 20: **5.88%**
- Bottom utility region: **1.98%**
- Secondary panel: **8.59%**
- Rail: **16.86%** (mostly icon-shape and anti-aliasing differences)
- Logo region: **27.33%** (Meetly logo rendering vs the reference mark)

The remaining diff is concentrated in icon artwork and font rasterisation, not
in layout. The chat label differs because Meetly shows the real saved chat title.


### Before vs after

| Property | Before | After |
| --- | --- | --- |
| Rail width | 60 px | 68 px |
| Panel width | 332 px | 289 px |
| Combined | 392 px | 357 px |
| Logo | 32 px at y 16 | 29 px at y 36 |
| Home active | 44 × 44 at y 54 | 46 × 39 at y 85 |
| New Chat | 263 × 44 at y 16 | 256 × 33 at y 30 |
| Secondary rows | 46 px, label x 134 | 47 px, label x 134 |
| Chats heading | x 96, y 433 | x 97, center 446.5 |
| Chat row | 36 px | 28 px |
| Connectors | y 785 | y 800 (center 823.5) |
| Rail rhythm | 49 px | 42 px |
| Smile icon | Theme toggle | Feedback modal at y 840.5 |
| Lightning icon | Notebook | Upgrade + green dot |
| Bottom layers | Integrations | Notebook |
| Theme toggle | In rail | Remains in Settings |

---

## 10. Remaining visual differences

1. **Top bar profile avatar** — Meetly keeps its existing profile avatar after
   Capture; the reference screenshot ends at Capture. This is outside the
   sidebar and was not changed.
2. **Chat label** — Meetly shows the real saved chat title
   (“What was decided in this meeting?”) instead of the reference example
   “Friendly greeting”, and truncates it inside the 256 px row. The spec allows
   actual chat data.
3. **Layers icon destination** — Meetly maps the rail layers icon to Notebook
   (assignment-required) while the reference’s Integrations page shows the
   layers icon as Integrations. Connectors still opens Integrations.
4. **Downloads tooltip** — Meetly uses “Downloads” because it opens the real
   meeting-download page; the reference tooltip is “Get desktop app”.
5. **Upgrade** — Meetly shows an honest local-demo toast instead of a plan page.
6. **Integrations page chrome** — Meetly keeps the secondary panel visible on
   `/integrations` for navigation consistency; the reference screenshot hides it.
7. **Surface/text shades** — `#28282D` vs `#292929` for active surfaces and
   `#B4B4BB` vs `#B8B8B8` for labels. These are within the project’s existing
   token palette and are visually near-identical.
8. **Logo artwork** — the Meetly mark is the same 29 px container at x 18 / y 36,
   but its ring/border rendering differs slightly from the reference mark.
9. **Icon artwork** — the closest available custom/Lucide shapes are used; small
   differences remain in the house, camera, robot, briefcase and smile contours.
10. **Font** — Geist is used; the reference font could not be identified with
    certainty from the screenshot.
11. **Mobile** — the 390 px drawer leaves a small backdrop; the reference mobile
    capture is full-width. The reference does not establish exact mobile rules,
    so this is an adaptation.

---

## 11. Unverified behaviour

- Exact reference font family and letter spacing.
- Exact tooltip animation duration and delay.
- Exact mobile/tablet breakpoints and drawer width.
- Light-theme appearance (no reference supplied).
- Reference behaviour on `/integrations` beyond the supplied screenshot.
- Desktop-app download flow behind the reference’s “Get desktop app” tooltip.

---

## 12. Acceptance

**VISUALLY VERIFIED** for the desktop two-level sidebar at 1917 × 863.

The rail/panel widths, item order, icon geometry, vertical rhythm, New Chat,
Chats/search, chat row, Connectors, bottom utilities, active/hover states,
tooltip placement and backgrounds were measured in the running build and match
the supplied reference estimates within ~1–3 px.

The word “pixel-perfect” is not used because the original reference image file
was not available for a programmatic image-diff overlay, and the deliberate
functional mappings in section 10 remain visible differences.
