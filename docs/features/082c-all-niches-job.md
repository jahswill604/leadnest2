# 082c Agent search: one job for all niches in Port Harcourt, with a tally

Test page only (`/admin/test-niches`). Nothing is saved. The main research is unchanged.

- **New button:** "All niches, Port Harcourt (up to 200 credits)". One agent job covers every niche in `NICHES` (`lib/site.ts`, 9 niches today). The cap is `ALL_CAP = 200` (`lib/engine/agent-limits.ts`), also limited by what is left today.
- **New brief:** `buildAllNichesBrief` in `lib/engine/agent.ts`. Lists every niche, tells the agent its credit budget, says to give every niche at least 3 differently worded searches and never spend more than a third of its effort on one, and to tag each result with its niche. "Jobs and hiring" counts a person hiring a worker as a lead; a company vacancy is not. About 4,100 characters with 9 niches; the already-found list still fits under the 10,000 limit.
- **Niche on every result:** the answer schema has a `niche` field (read also from `category`). Code: `AgentItem.niche`, `rowOf`, `screenDeepAction` passes it through.
- **Tally after the run:** credits used, requests kept to check, credits per kept request, and found and kept per niche, plus the niches with no result at all. This is the first real cost-per-lead number.
- **Capped-run check:** when the job stops at its cap the log says whether its gathered results were kept. If the job failed at its cap and kept nothing, the log says so (this is the open risk from 082).
- Rounds: the all-niches job runs one job only (no Continue). The old per-niche "Agent search" button is unchanged.
- Tests: 10 in `lib/engine/agent.test.ts` and the full suite (147) pass locally with Node 22. Type check shows only the old error in `business.test.ts`. Vercel build and a live run not seen.
- Not known: how evenly the agent spreads 200 credits over 9 niches. The tally exists to show that.
