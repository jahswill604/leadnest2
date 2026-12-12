# 056: X queries that return posts, one day window, old queries removed

Date 2026-12-12. Commits: `add9f2a`, `ab12c43`, `469a3a6`, then the rebuild commit (see git log).

## Problem
The engine had saved no Port Harcourt lead from X search. Database check: 43,000 old loose-keyword queries were still in `sources` (the 053 SQL move to `query_old` was never applied), and the 1,000 new quoted queries had never run. Live log: every X search ended `0 posts found`, 0 credits.

## Cause (tested live against X through Firecrawl Alexandria, 28 day window)
- The search is a research search that samples at most 10 posts. Three exact parts (ask phrase + item + city), the 053 shape, returned 0 posts in 24 of 24 live searches.
- Short ask phrase + city worked: `"anyone know" "Port Harcourt"` (4 posts, 3 real requests), `"please recommend" "Port Harcourt"` (5 posts, 4 real), `"I need" "Port Harcourt"` (7 posts, noisy), `"looking for" "Port Harcourt"`, `"where can I buy" "Port Harcourt"`.
- Item or area queries gave 0 or adverts: `cobbler "Port Harcourt"` 0, `"anyone know" "Rumuokoro"` 0, `"I want to rent" "Port Harcourt"` 0. `"who can" "Port Harcourt"` returned politics. Natural language item queries ("I need a reliable AirPods in Port Harcourt"): 0 real requests in 6 searches, mostly sellers.

## Built
- Old unquoted X queries deleted from `sources` (owner request). Migration file `supabase/migrations/20261212160000_x_queries_rebuild.sql`.
- `lib/engine/x-query-gen.ts` rebuilt. Tier 1: 41 short ask phrases x ("Port Harcourt", "Rivers State", "Portharcourt"), niche label `Ask phrases` (sorts first, so tier 1 wins ties). Tier 2: natural language `<ask> <item> in <city>` per niche (low yield, runs after). Tier 3: ask phrase + each area (0 in the live test, last). Plan size about 7,400 unique queries; the owner asked for 10,000 more, and padding with zero-yield queries was not done.
- `seed.ts`: seeds the whole plan (`SEED_TARGET` 20,000 caps at the plan size), in batches of 1,000.
- `social-run.ts`: X window is 28 days on 2026-12-12 only, then one day (from_date = to_date = today, UTC). An empty search no longer rests 7 days. The live log prints the window.
- Test `x-query-gen.test.ts`: 4 pass in the sandbox (Node 22, `--experimental-strip-types`).

## Not done / limits
`tsc` and `next build` not run; live run not done. Window day is UTC, one hour behind Nigeria. If tier 1 returns little on a one day window, the next step is a Firecrawl deep research (firecrawl_agent) pass, or more ask phrases and spellings (for example "PH", "Port-Harcourt").

## Owner must do
Open `/admin`, press Run research now, and send the live log lines `X: ... Window` and `result: N posts found`.
