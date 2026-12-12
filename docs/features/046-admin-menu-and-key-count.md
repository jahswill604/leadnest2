# 046 Admin menu and Firecrawl key count
Date 2026-12-12

What was made: a six-tab menu for the owner area (Engine, API keys, Leads, Users, Activity, Settings). The Firecrawl key count now sits at the top of /admin.

Why the count was not seen: the 041 key box was drawn by `layout.tsx` at the very bottom of /admin, under Latest jobs, and it counted keys by splitting on commas only. 046 moves a count-only box to the top of /admin. It uses `buildPool` (the same parser the engine uses, so the number matches what the engine really uses) and makes no call to Firecrawl, so it always shows at once. Credits per key moved to /admin/keys.

Files added or changed (all in `app/admin/`):
- `layout.tsx` (menu only), `admin-nav.tsx` (client, marks the open tab), `admin.css` (+ menu, chips, badges, meters)
- `page.tsx` (adds `<KeyStatus />` at the top and `<ResetPanel />` at the bottom), `key-status.tsx` (count box), `key-info.ts` (`poolSummary`, `checkCredits`), `fmt.ts`
- `keys/page.tsx`: key count, ready or used up, credits left per key (free check), Mark ready again, how to add a key
- `leads/page.tsx`, `leads/delete-lead.tsx`: search, filter by strength and category, open post, Delete (asks first)
- `users/page.tsx`: accounts, setup finished, categories, alerts on (read only)
- `activity/page.tsx`: credits by day (14 days), recent jobs, alerts and owner actions log
- `settings/page.tsx`, `settings/engine-switches.tsx`: Manual or Automatic, Pause or Resume engine, Vercel variable checklist (names only), live commit, quick links
- `more-actions.ts`: `clearKeySpentAction`, `deleteLeadAction`; `actions.ts` now revalidates all admin pages; `reset-panel.tsx` no longer wraps itself in `.container`

Decisions and why:
- Credits per key are fetched only on /admin/keys. /admin refreshes every 5 seconds during a research, so a Firecrawl call there would burn the rate limit.
- Variable checklist shows set or MISSING by name only. Values are never read out.
- Lead Delete is a hard delete. The same page can come back if Market Square is read again.
- Not built, ask first: maintenance mode, a switch to close sign-ups, deleting users (use Clerk), editing Vercel variables from the app (needs a Vercel token).

Checked: `tsc --noEmit` clean, 42 tests pass. `next build` and the pages NOT run live.
Owner must do: open /admin on the phone, confirm the key count box, tap through the six tabs, send a screenshot of anything odd.
Next: note 042, `reset_reading` SQL into migrations, repo HANDOFF.md up to date.
