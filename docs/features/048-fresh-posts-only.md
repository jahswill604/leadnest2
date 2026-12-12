# 048 Fresh posts only (last 24 hours) from 13 December
Date 2026-12-12

What was made: owner decision. From 2026-12-13 only posts from the last 24 hours become leads. Older posts are rejected, on X and on Market Square.

Files: `lib/engine/freshness.ts` (`staleReason`, the one place that holds the rule and the start date), `freshness.test.ts`; `parse.ts`, `social.ts` and `lead.ts` call it instead of the old 28 day check.

Decisions and why:
- Rolling 24 hours, not the calendar day. A daily research then loses nothing between two runs; a calendar-day rule would drop everything posted before the run time that morning.
- Switch date is `FRESH_ONLY_FROM_MS` (2026-12-13T00:00:00Z). Before it the old 28 day rule applies. To change the window, edit `FRESH_WINDOW_HOURS`.
- Leads already stored are NOT deleted; they keep their 28 day life (pg_cron). The feed and counts still read the 28 day rule for stored rows.
- Market Square pages that are too old are still kept in `market_listings` (feature 040); they just do not become leads.
- Manual research only finds a post if it is run within 24 hours of the post. A day with no research loses that day's posts.

Checked: `tsc` clean, 57 tests pass (2 new). Not run live.
Next: if the owner wants a longer window (for example 48 hours) change one number.
