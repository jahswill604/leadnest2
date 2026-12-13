# 075 Fix the 508 error: minute timer instead of self-call

Date 2026-12-13.

Cause: after each step the app called its own address (`/api/engine/run?chain=1`) to start the next step. Vercel answered 508 (loop detected) 95 times in 24 hours, so the chain broke and only the 30 minute GitHub heartbeat carried the research on. The 508 is the likely cause from the logs, not tested in isolation.

What was made:
- `kickResearch` is removed. `chainStep` is now `runOneStep` (`lib/engine/research.ts`): it takes the lease, runs one step, drops the lease and stops. The app never calls itself.
- `app/api/engine/run/route.ts`: `?chain=1` now means "run one step". Answers 202 at once as before.
- `startResearchAction` (`app/admin/actions.ts`) only starts the research (and logs). The panel messages say the first step runs within a minute (`research-panel.tsx`).
- Migration `20261213104052_engine_minute_tick.sql` (applied): enables `pg_net`; function `public.engine_tick()`; pg_cron job `engine-tick` every minute; job `engine-tick-cleanup` daily (keeps 2 days of cron logs). `engine_tick` calls the route only when `research_active` is true, `paused` is false and no step holds the lease. It reads two Vault secrets: `engine_url` (saved, `https://leadnest2-lk9j.vercel.app`) and `engine_trigger_secret` (the owner saves it, never in chat).
- GitHub heartbeat (`engine-run.yml`, every 30 minutes) is unchanged: backup, and the daily start in Automatic mode.

Secret (done 2026-12-13): a new `ENGINE_TRIGGER_SECRET` was generated at the owner's request and saved in Vercel (production and preview; redeployed) and in Vault as `engine_trigger_secret`. The owner must put the same value in the GitHub Actions secret `ENGINE_TRIGGER_SECRET`, or the 30 minute heartbeat gets 401. The real site address is `https://leadnest2-lk9j.vercel.app` (`leadnest2.vercel.app` is not this project); Vault `engine_url` holds it.
Live check: after the fix the timer call answered 202 and the research went from step 8 to step 9 (credits 145 to 165).

Trade-off: at most one step per minute (about 60 an hour). Steps near Vercel's 60 second limit may be cut off; the lease frees after 90 seconds and the next minute tick runs again.

Checked: `tsc` shows one old error in `business.test.ts` (not touched). `npm test`: 115 pass, 1 fail (`bonus.test.ts`, fails the same on the code before this change). `engine_tick()` run once on the live database: returned `secrets missing`, as expected. Both cron jobs exist and are active.
Not checked: `next build` (sandbox blocks Google Fonts; Vercel builds it), and a real step through the timer (needs the secret). A research is open right now, so once the secret is saved steps will start and spend credits.
