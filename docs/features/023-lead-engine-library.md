# 023 Chunks 24 and 25: lead engine library
Date 2026-12-11. No keys needed. Plain code, no AI per lead (rule 21).

What was made (all in `lib/engine/`, one job per file):
- `sitemap.ts`: reads `marketsquare.africa/sitemap.xml` (953 request pages, each with `lastmod`), `pickNewPages` skips stored URLs and pages older than 28 days, newest first, cap 60 per run.
- `parse.ts`: request page markdown to fields (category, title, LOCATION, POSTED, BUDGET, X link). Rejects: not Port Harcourt, job posts, adverts, older than 28 days, bad date, no contact. Contact rule: X handle becomes `https://x.com/<handle>`; a phone only if written in the post text.
- `niche.ts`: keyword map to the app niches, else `Other`.
- `score.ts`: score 0 to 100 (rule 8.3), label by age and score (rule 8.2), cold stored only at score 50 or more (matches the Supabase read policy).
- `lead.ts`: builds a `public.leads` row (source `marketsquare.africa (from X)`, poster `@handle`, urgency `Urgent` or null, fingerprint sha256 of URL first 32 hex).
- `engine.test.mjs`: 6 tests, all pass. Run on Node 22.6+ with `--experimental-strip-types` against a copy whose relative imports end in `.ts`.

Not run through `next build` (sandbox has no network). Types are plain and only `node:crypto` is imported.

Decisions: cold floor is 50 (same as the database policy) so nothing is stored that users could not see. Urgency and action detection are keyword rules; they can be tuned after real runs.

Owner must do: add the three Vercel keys (done 2026-12-11) and redeploy; roll the exposed Clerk, Supabase service role and Firecrawl keys.

Next: chunk 26 (fetch new pages with Firecrawl, call `buildLead`, insert with the service role, log `scrape_runs`), then 27 (daily cron) and 28 (relabel stored rows).
