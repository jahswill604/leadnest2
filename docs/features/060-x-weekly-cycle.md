# 060 X weekly query cycle
Date: 2026-12-12. Commits: `6cf12c6`, `66681a1` (the first push missed `firecrawl.ts` and `social-run.ts`, the second added them, so the build of `6cf12c6` alone may show an error).

What was made: X queries are no longer seeded from a big fixed plan. A cycle writes them: research, generate, clean, trial.
1. Research: reads recent saved leads per niche (free) and runs 3 Firecrawl web searches about how Nigerians word requests (about 2 credits each, skipped if X credits are low). Web search returns web pages, not X posts, so the saved leads are the stronger signal.
2. Generate: Groq (openai/gpt-oss-120b) writes new queries per niche from the winners, the retired list and the research. One call per niche.
3. Clean: anything already stored, retired queries included, is dropped; so are queries that do not name Port Harcourt or Rivers State, are too long, or have odd characters.
4. Trial: each new query gets 3 searches (one per day at most). A query that finds a lead becomes a winner. Three empty tries retire it; it is kept in `sources` so it is never written again.

Daily running (`lib/engine/x-pick.ts`, `social-run.ts`): about 80% of each slice goes to winners (most recent winners first, so a winner that stops finding leads sinks), about 20% to trials. When one side runs short the other fills the gap. Dormant and retired queries never run. This is a split by number of searches, which tracks credits because every X search costs the same.

Start-up batch: button "Create start-up batch (30 per niche)" in `/admin/settings` under "X queries" (8 niches, up to 240 queries). It loops small steps from the page (research first, then one niche per step). The weekly automatic cycle is OFF until the owner switches it on; then the 30 minute heartbeat starts one every 7 days (20 per niche) and advances it one step per ping. The owner decided to look at the yield of the first batch before adding more.

Files: migration `20261212190000_x_weekly_cycle.sql` (`sources.status`, `tries`, `last_found_at`, `generated_at`; table `x_cycle`), `lib/engine/x-cycle-calc.ts` (+ test, 8 tests), `x-cycle.ts`, `x-pick.ts`, `ai-queries.ts`, `firecrawl.ts` (`searchWeb`, `findWebHits`), `social-run.ts`, `app/api/engine/run/route.ts` (heartbeat calls `cycleTick`), `app/admin/settings/page.tsx`, `cycle-actions.ts`, `cycle-panel.tsx`.

Decisions: the backfill makes queries that already found a lead winners, makes the 123 short ask phrases (niche "Ask phrases", proven in the 056 live test) trials, and marks every other never-productive seeded query dormant (kept, not run). `seed.ts` is no longer called (the file is still in the repo; the GitHub tool cannot delete files).

Owner must do: (1) apply the migration in Supabase BEFORE pressing Run research now, otherwise the X step fails with an alarm that names the migration; (2) confirm `GROQ_API_KEY` in Vercel; (3) open `/admin/settings`, press Create start-up batch, report the notes it shows; (4) run research for a few days, then report the winner / trial / retired counts shown in the same box.

Not run: `next build`, a live Groq or Firecrawl call, the migration. `tsc` shows only the old error in `business.test.ts`; 88 tests pass.

Not built yet (planned in the owner's summary): more sources (Reddit, Nairaland, other sites, then Facebook, Instagram, TikTok), verification of suggested sites, a phone-number-only rule for websites.

Next: 061.
