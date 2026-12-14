# 084d. The Firecrawl agent runner that saves leads

Owner (2026-12-14): build the Firecrawl agent into the main app. Before this, `agent.ts` was the "Deep search" test page and saved nothing.
- `agent-run-calc.ts` (rules, tested): cap 100, 200 or 300 credits (default 100); one run = one agent job; a run waits for the job (reading is free), gives up after 25 minutes, then screens the results 6 per step; Automatic waits 4 hours after a run ends; each run gets a different slice of 10 short phrases (`sliceOf`), best web-search phrases first, wrapping around; links already handled are never screened twice.
- `agent-run.ts`: one bounded step. Starts a job with the all-niches open brief (72 hour window, phrase slice, links already found), reads it, and when it ends counts its credits ONCE under source `agent` and saves each result like the web search does (page date read, doubtful or undated ones go to Unclear, nothing saved twice). Log lines start with "Agent:". State in `engine_kv` key `agent_run`.
- `agent-switch.ts`: lock `agent_lock`, same as the search lock.
- Wiring: "Find leads now" starts one run (manual, default cap 100). The minute timer only WATCHES an open run and saves its results (never starts one). With Automatic ON, the heartbeat starts a run 4 hours after the last one and carries it on.
- Decided here (owner can change): the agent is paid separately from the daily search cap (170) and from Market Square / X.
- The "100 ways" text was already removed in 083a; the phrase slice replaces it.
- Not known: whether Firecrawl returns partial results while a job is working, so results are saved when the job ends (not one by one as found); whether `add_credits` accepts the source `agent` (if not, the log says so and the count is lost, nothing else breaks).
- Tests: 8 new tests in `agent-run-calc.test.ts` pass (Node test runner). NOT run: the full suite, `tsc --noEmit`, the Vercel build, a live agent run. `agent-run.ts`, `agent-switch.ts`, the route and the button were written by hand and never compiled: build first.
