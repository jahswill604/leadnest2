# 034 Monthly credit budget governor
Date 2026-12-12.

What was made: the engine now spends a daily credit allowance instead of running unlimited (owner decision 2026-12-12: replaces rule 9 'no daily credit cap'; the owner stays on the free plan).

How the allowance works: the first run of each UTC day asks every key in the pool `GET /v2/team/credit-usage` (free, no credits) for `remainingCredits` and `billingPeriodEnd`. Each key spreads 90% of what it has left over the days until its own reset (10% reserve). The keys add up. That number is stored once per day in `credit_allowance`, so the plan follows real balances and each key's real reset date. If Firecrawl cannot be asked, the fallback is 30 credits per key.

Split: Market Square (1 credit a page) keeps 35% of the day reserved; X search takes the rest. Spending is counted in `credit_days` (`add_credits` function, service role only). Each slice checks what is left before every call and stops quietly (job ends 'done', result has `outOfBudget: true`, no alarm). `runQueue` returns early with 'daily credit budget used up' when both sources are out. Unspent credits are not lost: tomorrow's allowance is worked out from real balances again. A call that starts with a little left can overshoot by one call's cost.

Files: `budget-calc.ts` + `budget-calc.test.ts` (4 pure tests), `budget.ts` (database side), `firecrawl.ts` (counts credits after each call), `runner.ts`, `social-run.ts`, `queue.ts` (checks), `supabase/migrations/20261212010000_credit_budget.sql` (applied).

Check on the first live run: the X search cost. The code counts `creditsCost` from the response and falls back to 30 if it is missing; if the real cost is lower the day's X budget is under-used.

Not run live. `tsc` and `next build` not run (sandbox has no network). The 4 pure tests pass.

Next: chunk 3, the daily trigger (Vercel Hobby cron allows one run a day, so likely a free GitHub Actions schedule calling /api/engine/run).
