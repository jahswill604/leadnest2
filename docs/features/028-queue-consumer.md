# 028 Queue consumer
Date 2026-12-11.

What was made: `lib/engine/queue.ts` (`runQueue`). It does nothing while the engine is paused. Otherwise it marks jobs stuck in `running` for over 15 minutes as failed, keeps one `websites` job waiting (Market Square, niche `all`), claims up to 3 waiting jobs that have a handler, and runs them together. The route `app/api/engine/run` now calls `runQueue()`. `runMarketSquareSlice(jobId?)` now accepts a job the queue already made.

Files changed: `lib/engine/queue.ts` (new), `lib/engine/runner.ts`, `app/api/engine/run/route.ts`.

What the owner sees: after a run, `/admin` lists a websites job moving from waiting to running to done.

Decisions and why:
- Handlers are listed by batch. Social has no code yet, so social jobs are never claimed and nothing pretends to run (rule 9).
- Slices are stateless (they skip URLs already in `leads` or `rejected_items`), so only one websites job is seeded at a time to avoid two jobs scraping the same pages.
- Stuck jobs are failed after 15 minutes so one cut-off run cannot block the queue.

Not verified: `tsc`, `next build`, and a live run. `maxDuration` is 60 seconds; 20 sequential scrapes may exceed it on a Hobby plan.

Owner must do: confirm `ADMIN_USER_IDS`, `SUPABASE_SERVICE_ROLE_KEY`, `FIRECRAWL_API_KEY`, `CRON_SECRET` in Vercel; open `/admin`.

Next: the social batch (Firecrawl search to discover, scrape to read posts and comments, `sources` list), then 27 (`vercel.json` cron) and 28 (relabel by age).
