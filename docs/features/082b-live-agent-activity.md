# 082b Agent search: live activity, playground settings, fuller brief

Test page only. Nothing is saved.

- **Live activity:** the screen polls the agent job every 4 seconds and shows Firecrawl's run trace (the same feed as its playground): planning, reasoning summaries, searches, pages opened, helper agents, problems and how the run ended (including "refused"). Code: `traceLines` and `agentPoll` in `lib/engine/agent.ts`; `pollDeepAction(jobId, since, tail)` in `deep-actions.ts`; live box in `deep.tsx`.
- **Playground-like start:** `effort: medium`, `exchange: { enabled: true }` (all tools), browsing from Nigeria; if Firecrawl answers 400 the request is retried without the extras.
- **Fuller brief:** says who LeadNest is, what a good lead and a non-lead look like, and how to work (plan first, many queries, read comments, try new angles, do not stop after the first batch). Still under 10,000 characters with the already-found list.
- Tests: 8 in `lib/engine/agent.test.ts` pass locally (Node 22). Type check, full suite and Vercel build not run by the writer. The live feed has not been seen against the real trace.
- Not known: exact field names inside real `tool_call` events; lines are read from `parameters.query`, `parameters.url` and similar names and fall back to "Using <tool>".
