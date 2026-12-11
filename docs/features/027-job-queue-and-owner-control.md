# 027 Job queue, runner and owner control
Date 2026-12-11. Commits `5057c6f` (tables), `510a872` (runner, cron route), and the one that adds this note (owner control).

What was made:
- Tables (RLS on, no policies, service role only): `engine_control` (one row, pause switch), `scrape_jobs` (one row per job: niche, batch social or websites, status, cursor, counts, credits), `sources` (source list with `leads_found`), `rejected_items` (url plus reason, so wrongly rejected leads can be audited), `engine_events` (alert log for the owner).
- `lib/engine/runner.ts`: `runMarketSquareSlice()` does one slice of 20 pages of the Market Square website batch and logs a job. It checks Pause and Stop before every page.
- Auto-pause, never auto-end: if one slice uses more than 100 credits, or 5 scrape failures happen in a row, the engine PAUSES itself, writes an alert to `engine_events`, and waits for the owner. Failed pages are not saved as rejected, so they are tried again.
- `/admin` (owner only, gate in `lib/admin.ts` reads Vercel variable `ADMIN_USER_IDS`, others get a 404): status, Pause, Resume, Stop everything, Stop this job, Dismiss alert, credits today, latest jobs. Nothing there deletes leads or history.
- `app/api/engine/run/route.ts`: cron entry, needs `Authorization: Bearer CRON_SECRET`. NOT scheduled yet (no `vercel.json`).

Owner decisions this chunk serves (2026-12-11):
- Engine runs in BATCHES per niche: social media first, then public websites, then the next niche; 2 or 3 jobs at once.
- All social media (Facebook, Instagram, TikTok, X, Reddit and others) plus 1,000+ public websites per niche. Port Harcourt only for now.
- QUALITY OVER CREDITS: search to discover, scrape to read, include comments (also comments under posts that are not about the niche). Skip only what is certainly useless (already seen, clearly other city, job post). When unsure, scrape. No daily credit cap.
- Source list grows over time. Every source is searched every cycle; sources with more leads go first, quiet ones last (a quick pass, no stone unturned).
- Contact rule: Facebook, Instagram, TikTok, X: profile link is enough. Reddit and similar sites and public websites: a direct contact is required, else do not list.
- PUBLIC content only. No login, no private groups, no auto-joining. Later (Phase 8): users connect their OWN pages through an official connector; those leads are private to that user.

Decisions and why: pause (not stop) on alarms so no work is lost and the owner chooses. Owner gate by env variable so no id is in the public repo.

Owner must do: set Vercel variable `ADMIN_USER_IDS` to the owner's Clerk user id, then redeploy. Open `/admin` on the phone and check it.

Not done yet (next): the queue consumer that picks 2 or 3 waiting jobs and runs social and website batches per niche (needs Firecrawl search and a source discovery step); per-job Restart; the owner message by email or phone (needs a channel choice); `vercel.json` cron (chunk 27); relabel by age (chunk 28). Not run through `tsc` or `next build` (sandbox has no network); Vercel builds it.
