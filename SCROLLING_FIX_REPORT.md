# Scrolling Fix Report

**Status: FIXED and verified at 1917 × 877, 1440 × 900, 1366 × 768 and 1280 × 720.**

The landing page and the app dashboard both expose their complete content by vertical
scrolling. The visual design, dimensions, typography, sidebar and header were not
changed.

> **Update — full marketing page:** the landing page now contains the full
> Fireflies.ai section stack (hero, logo strip, product intros, features, outcomes,
> integrations, adoption, testimonials, roles, security and final CTA). The same three
> fixes keep the whole document scrollable: it is about **8,050 px** tall at 1917 × 877
> and **8,073 px** at 1440 × 900, with no horizontal overflow and the final CTA fully
> reachable. The hero still fills the first viewport.

---

## 1. Root cause

The page was caught in a **fixed-height + clipping chain** rather than a single bad
rule:

1. `globals.css` set `height: 100%` on **both** `html` and `body`. That pinned the
   document body to exactly one viewport height instead of letting it grow with its
   content.
2. The landing shell (`LandingPage.tsx`) used `overflow-hidden`. Combined with the
   fixed body height, this made the landing wrapper a clip container: when the hero
   (header 82 px + 718 × 652 image + spacing ≈ 769 px tall) was taller than the
   viewport, the overflowing bottom could be clipped instead of extending the document
   scroll area.
3. The app content column in `AppShell.tsx` was a flex column **without `min-h-0`**.
   A flex item's default `min-height: auto` can stop the inner `main` scroll region
   from shrinking on short windows, which is the dashboard-side version of the same
   symptom.

At 1280 × 720 the hero needs **769 px**, i.e. **49 px more than the viewport**; at
1366 × 768 it needs 1 px more. Those are exactly the cases where a fixed/clipped body
loses the lower part of the hero. Larger viewports fit the hero and never needed to
scroll.

## 2. CSS / components responsible

| Rule | File | Problem |
| --- | --- | --- |
| `html, body { height: 100% }` | `frontend/src/app/globals.css` | Body could not grow past one viewport height |
| `overflow-hidden` on the landing root | `frontend/src/components/landing/LandingPage.tsx` | Turned the landing shell into a clip/scroll container |
| Missing `min-h-0` on the app flex column | `frontend/src/components/layout/AppShell.tsx` | Allowed the inner `main` scroll region to be squeezed instead of scrolling |

Nothing else was clipping. The sidebar, header, toast host, help button and modals were
audited and are not the cause:

- The toast host is `pointer-events-none` and only toasts accept pointer events.
- The fixed help button and onboarding pill are small controls, not full-screen layers.
- `Modal` correctly restores `document.body.style.overflow` on close and on Escape.
- The composer dropdown does not lock the body at all.

## 3. Files modified

- `frontend/src/app/globals.css`
- `frontend/src/components/landing/LandingPage.tsx`
- `frontend/src/components/layout/AppShell.tsx`

## 4. Exact changes

**`frontend/src/app/globals.css`** — let the body grow with content:

```css
/* before */
html,
body {
  height: 100%;
}

/* after */
html {
  height: 100%;
}

body {
  min-height: 100%;
  background-color: var(--color-base);
  /* …existing body styles… */
}
```

**`frontend/src/components/landing/LandingPage.tsx`** — clip horizontally only, so the
hero can extend the document vertically:

```diff
- <div className="relative min-h-dvh overflow-hidden bg-[#10082D] text-white">
+ <div className="relative min-h-dvh overflow-x-clip bg-[#10082D] text-white">
```

**`frontend/src/components/layout/AppShell.tsx`** — restore the flex-column minimum:

```diff
- <div className="flex min-w-0 flex-1 flex-col">
+ <div className="flex min-h-0 min-w-0 flex-1 flex-col">
```

No dimensions, colours, spacing, fonts, sidebar items, header layout, composer, cards
or recent-meeting rows were changed.

## 5. Viewports tested

- 1917 × 877
- 1440 × 900
- 1366 × 768
- 1280 × 720

Also spot-checked the supplied reference size **1901 × 898** and the mobile layout at
390 × 844.

## 6. Scrolling verification results

Measured on the rebuilt production server with real wheel events, then confirmed with
`window.scrollTo` / `main.scrollTo`.

| Viewport | Landing document | Landing scroll result | Home `main` | Home scroll result |
| --- | --- | --- | --- | --- |
| 1917 × 877 | 877 px tall, fits | no scroll needed | 1236 px content / 805 px viewport | scrolls 431 px; last row visible at y672–749 |
| 1440 × 900 | 900 px tall, fits | no scroll needed | 1236 / 828 px | scrolls 408 px; last row visible at y695–772 |
| 1366 × 768 | 769 px tall | scrolls 1 px to reveal the hero bottom | 1236 / 696 px | scrolls 540 px; last row visible at y563–640 |
| 1280 × 720 | 769 px tall | scrolls 49 px; hero bottom and prompt bar reachable | 1236 / 648 px | scrolls 588 px; last row visible at y515–592 |

Additional checks:

- **Body now grows with content**: at 1280 × 720 the computed body height is **769 px**
  (it was pinned to 720 px before the fix).
- **No horizontal scrollbar**: `scrollWidth − clientWidth = 0` at every viewport.
- **Sidebar stays put**: only the `<main>` region scrolls on the dashboard; the rail and
  panel do not move.
- **Header stays put**: the dashboard header remains in its existing position.
- **Modal scroll lock released**: Help opens with `body { overflow: hidden }`, and
  closing it (button or Escape) restores `overflow: visible`.
- **Dropdown does not lock scrolling**: the composer menu opens/closes without touching
  the body, and wheel scrolling still works afterwards.
- **Console**: no errors or warnings on `/` or `/home`.
- **Build**: `npx tsc --noEmit`, `npm run lint` and `npm run build` all pass.

### Reference-size render

At 1901 × 898 the landing hero fits exactly (`scrollHeight = 898`,
`clientWidth − scrollWidth = 0`) and matches the supplied reference composition:
`fireflies.ai` logo + wordmark, trust row, “Fireflies AI / NoteTaker” headline,
description, CTA, and the single 718 × 652 hero image with its own cards, wand tile and
prompt bar.

## 7. Remaining issues

- The landing page is intentionally a single full-viewport hero, so at 1440 × 900 and
  1917 × 877 it fits without scrolling; scrolling only appears on shorter windows,
  which is the correct behaviour.
- The hero image is the supplied composition used unmodified; it is never upscaled
  above its native 718 × 652.
- On the dashboard the content scrolls inside `<main>` (sidebar and header stay fixed),
  matching the existing layout. The browser's outer scrollbar is not used there by
  design.
- No unrelated redesign was made.

---

## Evidence

Before (1280 × 720):

- `screenshots/scroll-before-landing-top.png`
- `screenshots/scroll-before-landing-bottom.png`
- `screenshots/scroll-before-home-top.png`
- `screenshots/scroll-before-home-bottom.png`

After — landing:

- `screenshots/scroll-fixed-landing-top-1917.png`
- `screenshots/scroll-fixed-landing-top-1440.png`
- `screenshots/scroll-fixed-landing-top-1366.png`
- `screenshots/scroll-fixed-landing-top-1280.png`
- `screenshots/scroll-fixed-landing-bottom-1917.png`
- `screenshots/scroll-fixed-landing-bottom-1440.png`
- `screenshots/scroll-fixed-landing-bottom-1366.png`
- `screenshots/scroll-fixed-landing-bottom-1280.png`
- `screenshots/scroll-fixed-landing-reference-1901.png`

After — home:

- `screenshots/scroll-fixed-home-top-1917.png`
- `screenshots/scroll-fixed-home-top-1440.png`
- `screenshots/scroll-fixed-home-top-1366.png`
- `screenshots/scroll-fixed-home-top-1280.png`
- `screenshots/scroll-fixed-home-bottom-1917.png`
- `screenshots/scroll-fixed-home-bottom-1440.png`
- `screenshots/scroll-fixed-home-bottom-1366.png`
- `screenshots/scroll-fixed-home-bottom-1280.png`
