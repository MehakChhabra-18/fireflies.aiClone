# Remaining Gaps — Home UI

These are the known differences and honest limitations after the Home UI implementation.

## Reference vs implementation

1. **Content column x-position** — the column is centred in the main area at x = 758. The written
   specification’s x ≈ 706 is ~52 px left of the true centre of the app’s 1560 px main area. The task
   explicitly asks for the column to be centred in the area remaining after the sidebar.
2. **Reference height** — the supplied reference capture is 1917 × 863; verification used the
   requested 1917 × 877 viewport.
3. **Recap artwork** — the banner uses a local CSS gradient/glow treatment instead of the reference’s
   proprietary textured artwork. The banner is a visual placeholder: clicking it shows an honest
   “2026 Recap is a visual placeholder” toast. There is no real recap feature or recap data.
4. **Meeting data** — the reference shows “Yesterday” and `EN2009d.Mix-Headset.wav`. The app shows
   its real date group (“Wed, Dec 9” in the current data) and real meeting titles. The latest
   meeting in the app’s data is the Interview discussion, which has no audio, so no upload arrow is
   shown on that row. AMI rows with audio show the upload arrow when they appear.
5. **Card counts** — Daily Brief shows “1 meeting” when a latest meeting exists; Recent meetings
   shows the real API count (currently 10), not the reference’s example 1.
6. **Meeting Prep** — “No upcoming meetings” is an honest empty state; there is no calendar
   integration.
7. **Usage indicator** — the green **2** is the existing demo-plan allowance
   (`FREE_MEETINGS = 2`), not a backend usage count. There is no usage/entitlement API.
8. **Onboarding progress** — the pill shows the real checklist progress (currently **3/5**), not the
   reference’s example **1/7**.
9. **Auto scope** — the Home composer’s Auto/latest scope selector was removed to match the
   reference toolbar order. AskFred still owns meeting-scope selection on its own page.
10. **Layers composer control** — there is no implemented layers tool; the button shows an honest
    “additional composer tools are not available” toast.
11. **Header profile** — the profile avatar is hidden only on `/home` to match the reference. It
    remains available on all other routes.
12. **Upgrade** — still a local-demo toast, not a billing page.
13. **Capture** — transcript upload is real; Zoom/Google Meet capture options remain visibly marked
    as coming soon and disabled.
14. **Mobile/tablet** — no reference was supplied. The layout stacks to a single column and keeps the
    floating controls; this is a practical adaptation, not a verified mobile match.

## Landing page

15. **Branding** - the landing header pairs the supplied Fireflies mark with **fireflies.ai**; the
    footer and the site-assistant header name **FireFlies AI Clone** explicitly, and the browser
    metadata and all other user-facing app copy use **FireFlies AI Clone**. The sidebar's original
    mark is unchanged because the sidebar has its own specification and was not modified. Internal
    storage keys (`meetly-*`) keep their names so persisted data keeps working.
16. **Hero image** - the hero uses the supplied complete 718 × 652 PNG
    (`frontend/public/landing/hero-complete.png`) unmodified. The feature cards, magic-wand tile and
    prompt bar are part of the image and are not interactive.
17. **Landing structure** — the landing page now renders the full marketing sequence from the
    supplied screenshots: hero, customer logos, product intros, features, outcomes, integrations,
    adoption, testimonials, roles, security, final CTA and a branded footer.
18. **Navbar** — the header is the same `#10082D` as the hero (no translucent tint, blur or border),
    and its content uses the same centred `max-w-[1390px]` container with `px-6 / sm:px-8 / lg:px-12`
    gutters, so the logo and CTA keep clear space on both sides.
19. **Landing assistant** — the floating message button opens a real site assistant
    ("Hi! I'm the FireFlies AI Clone assistant. How can I help you?"). It answers questions about the
    site and its features through `POST /api/site-assistant`. Provider order is Gemini → Groq →
    a local site-guide FAQ. It does not read the visitor's meeting library.
20. **Gemini quota** — the configured Gemini free-tier key has exhausted its daily request quota
    (20/day, 429 RESOURCE_EXHAUSTED). Until the quota resets or billing is enabled, answers fall back
    to Groq when `GROQ_API_KEY` is configured in `backend/.env`, or to the clearly labelled local
    extractive/site-guide answer otherwise. AskFred labels a local fallback in the UI; the landing
    assistant silently uses its site-guide FAQ.
21. **Groq fallback** — set `GROQ_API_KEY`, `GROQ_MODEL` (default
    `llama-3.3-70b-versatile`), `GROQ_BASE_URL` and `GROQ_TIMEOUT_SECONDS` in `backend/.env` and
    restart the backend. Gemini remains primary; Groq is only tried on a Gemini failure/timeout/quota.

## Recent fixes and verification

22. **Navbar seam** — the landing header and hero both use the exact `#10082D` background with no
    border, shadow or translucent tint. Pixel samples above and below the 82 px boundary are
    identical `(16, 8, 45)`. The header keeps its height, padding, logo/CTA positions and typography.
23. **New Chat is separate from AskFred** — the sidebar **New Chat** button, the Home composer and the
    saved-chat list all use the dedicated `/chat` workspace. `/askfred` remains a separate page with
    its own meeting picker and grounded-question layout. Resetting New Chat clears `?q=`/`?chat=` from
    the URL, so a refresh cannot reopen the old conversation.
24. **Feature latency (real endpoints, current machine)** — transcript preview **98 ms**, transcript
    import **19 ms**, transcript read **6 ms**, summary generation **434 ms**, scoped AskFred **359 ms**.
    The summary/AskFred timings are the local extractive fallback because the Gemini free-tier quota is
    exhausted and `GROQ_API_KEY` is empty.
25. **Test suites** — import check passed, AI pipeline **79/79**, recording upload **22/22**, PDF
    export **32/32**, notebook **48/48**, phase 5 **58/58**, AskFred **34/34**, type contract passed.

## Status

The Home UI is **VISUALLY REVIEWED** at 1917 × 877. The landing page and its assistant are verified
at desktop, tablet and mobile widths. No dead buttons were introduced; the recap, layers, upgrade and
meeting-prep surfaces are explicitly labelled placeholders or honest empty states.
