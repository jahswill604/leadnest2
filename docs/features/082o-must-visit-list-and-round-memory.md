# 082o: must-visit list first, then own choice; memory between rounds

Owner (14 Dec 2026): give the agent a fixed list of sites. It goes through all of them first for all 9 niches (100 ways to ask each). Then it chooses freely: deeper on list sites that worked, or new sites. Same for extra niches. All 3 rounds. 60% of credits on the list, 40% on free choice. Rounds remember what earlier rounds searched.

## Changes
- `lib/engine/agent-open.ts`: `MUST_VISIT`, `listFirst`, `earlierRounds`, `LIST_CHECKS`, `assemble` with memory (kept only if it fits, 400 characters left for already-found links).
- `lib/engine/agent-followup.ts`: two stages and memory in the follow-up brief.
- `app/admin/test-niches/deep-actions.ts`: `visited` parameter.
- `app/admin/test-niches/deep.tsx`: collects opened sites and searches from the live feed, sends a digest (30 sites, 12 searches) to the next round, and logs "Round N list check".

## Not done / not run
- Tests, type check, Vercel build and a live run were not run. Prompt length not measured (list text 893 characters).
- The single-thing "Agent search" box brief is unchanged.
- The agent cannot be forced to follow the order; the list check line shows what the feed contains.
