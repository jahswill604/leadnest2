# 037 Research runs on the server
Date 2026-12-12, commit `3c5737d`. Changes the Manual run of feature 036 (owner: the research must keep going when the phone locks).

What was made: the Run research now button only STARTS a research. The server then runs the steps one after another by itself; the phone and the admin page are not needed. Manual mode still never starts a research on its own; only Automatic does, once every 24 hours.

How it works: `app/api/engine/run` answers 202 at once and runs one step in the background with `after()` (`maxDuration` 60). When a step ends and the research is still open, the step pings `/api/engine/run?chain=1` on the same address with the trigger secret, which runs the next step the same way. A lease column (`engine_control.research_lease_until`, 90 seconds) lets only one step run at a time, so the chain and the heartbeat never double up. The 30 minute GitHub heartbeat is the safety net: it carries on ANY open research, also in Manual mode (`autoDecision` change), and starts a new one only in Automatic mode.

What the owner sees on /admin: Mode, Run research now (or Continue research while one is open), End this research, and a live line (steps and credits) refreshed every 5 seconds while the page is open. Pause, Stop everything and End this research stop the chain. Key switching and the daily credit allowance are unchanged.

Files: `lib/engine/research.ts` (`takeLease`, `dropLease`, `chainStep`, `kickResearch`; `autoTick` now only decides), `research-calc.ts` + test (4 tests pass), `app/api/engine/run/route.ts`, `app/admin/actions.ts` (`startResearchAction` kicks the first step, `stepResearchAction` removed), `app/admin/research-panel.tsx` (watches only), migration `20261212030000_research_lease.sql` (applied).

Heartbeat answers: Manual with no open research: `manual mode: no open research, nothing started`; otherwise HTTP 202 `accepted`.

Risks: a step that runs longer than 60 seconds is cut off; the lease frees after 90 seconds and the heartbeat resumes it within 30 minutes. Not run live. `tsc` and `next build` not run (sandbox has no network); Vercel builds are the check.

Owner must do: check the Vercel build is green, press Run research now once, lock the phone for a few minutes, reopen /admin and read the steps and credits.

Next: read the first live run (X search credit cost, steps, any step failure), then Facebook excerpt parser and website batches.
