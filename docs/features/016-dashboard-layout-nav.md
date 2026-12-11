# 016 Dashboard layout and navigation (chunk 18)
Date 2026-12-11. Commit: see `git log` (message starts with 'Chunk 18').

What was made: one shared shell for all `/dashboard` pages, a four-item navigation, and two new pages.

Files added: `lib/app-nav.ts` (one list: Leads, Saved, Settings, Help, plus `isActive`), `components/AppNav.tsx` and `components/app-nav.css` (desktop header links with the current page bold and blue), `app/dashboard/layout.tsx`, `app/dashboard/saved/page.tsx`, `app/dashboard/settings/page.tsx`.
Files changed: `components/AppHeader.tsx` (uses `AppNav`), `components/BottomNav.tsx` (uses the same list, marks the current tab), `app/dashboard/page.tsx` (no longer renders the header or the gate itself).

What the user sees: header links on desktop and a four-tab bar on phones (Leads, Saved, Settings, Help); the current page is marked. Saved is an empty state placeholder. Settings shows the saved onboarding answers (niches, lead type, city, neighborhoods, lead strength, 28 days, alerts) read-only, with a Change your answers button to `/onboarding`.

Decisions and why: the onboarding gate moved from the dashboard page into `app/dashboard/layout.tsx`, so every page under `/dashboard` is protected once (still fails open if the read errors). The Preferences link was replaced by Settings. Tab icons reuse existing icons (`check`, `user`, `search`) because no new icons were added. Onboarding still uses `AppHeader` directly, so it shows the same nav.

Not run through `next build` (no sandbox network); Vercel builds it. Not visually checked.

Next: chunk 19 (lead feed with filters). The feed has nothing to show until the lead engine (Phase 7) fills the `leads` table, so build the feed UI against an empty table with the empty state, or build the lead engine first (owner decision).
