# 082a Agent search: empty answers explain themselves

Commit 401c73b. Test page only. Nothing is saved.

After the first run the agent finished with 0 found and 0 credits, and the screen could not say why.

- `lib/engine/agent.ts`: rows are read with close field names; dropped rows are counted; credits read from `creditsUsed` or `credits_used`; an empty or partly dropped answer carries a `note` (field names and the first 300 characters of the answer); the brief asks for every candidate and not an empty list when a site needs a login.
- `app/admin/test-niches/deep.tsx`: the log shows seconds taken and the note; button and heading renamed "Agent search" (name clash with the 070b deep web search).
- Tests: 7 in `lib/engine/agent.test.ts` pass locally (Node 22). Type check, full suite and Vercel build not run by the writer.
