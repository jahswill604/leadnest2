# 033 Firecrawl key pool
Date 2026-12-12, commit see git log.

What was made: many Firecrawl keys in one Vercel variable. The first key not spent is used; on HTTP 402 (out of credits) or 401 (bad key) it is marked spent and the next key is tried; on 429 (per-minute limit) the next key is tried without marking. A spent key is tried again after 24 hours (a refused call costs no credits; free plans reset on each account's own date, so no calendar-month guess). When every key is spent the engine pauses once with the reason and an alarm on /admin.

Files: `lib/engine/key-pool.ts` (pure parsing and choice), `key-pool.test.ts` (4 tests), `key-state.ts` (Supabase state, pause), `firecrawl.ts` (all calls go through `post()`), `supabase/migrations/20261212000000_firecrawl_keys.sql` (applied).

Vercel variables: `FIRECRAWL_API_KEYS` (comma separated, used in order, set 2026-12-12 with 7 keys) and the old `FIRECRAWL_API_KEY` is KEPT as the last fallback. To add keys later: append to `FIRECRAWL_API_KEYS`, redeploy.

Decisions: monthly budget replaces rule 9 'no daily credit cap' (owner, 2026-12-12). Owner stays on the free plan.

Not run live. `tsc` and `next build` not run (sandbox has no network). The 4 pure tests pass.

Owner must do: redeploy after the variable change (it was added after the last build). Check Firecrawl's terms on several free accounts.

Next: chunk 2, the monthly budget governor (daily allowance, spend order), then the daily trigger.
