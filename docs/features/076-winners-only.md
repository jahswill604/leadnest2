# 076 (part 1) Winners only, automatic generators off

Date 2026-12-13. Owner decision: remove every search except the winners; later add about 5 new searches a day in the winners' shape (one phrase plus one place), run them, blacklist the ones that find nothing, keep the ones that find real leads. Searches must cover all states, not only Port Harcourt. This replaces the "add on top of the 32,000" plan in Handoff 46.

Done:
- Backup first: table `public.sources_backup_20261213` (RLS on, no policies) holds a copy of every row, including the ones the engine re-made during the cleanup. To restore, insert the rows back into `sources` (service role).
- Deleted every `kind='query'` row that was not a winner: 32,062, then 182 and 152 that the engine re-made. Kept: 18 X winners, 3 Instagram winners, the 2 X cursor rows (`x:seed:cursor`, `x:seed2:cursor`, not searches, never delete) and the 124 website rows (public sites, not searches).
- No foreign key points at `sources`, so no lead was touched.
- The engine was re-making searches by itself (AI top-up from the winners, copying X winners to the other platforms, the deep-web generator). All three are switched off with one constant, `AUTO_TOPUP = false` in `lib/engine/switches.ts` (used in `x-topup.ts`, `other-run.ts`, `deep-search.ts`). The weekly X cycle was already off (`x_cycle.enabled = false`). Checked live after deploy: the table stayed at 21 winners, 2 cursors and 124 sites.
- The open research then ended with "Nothing new to search right now": the winners had been searched recently. This is expected.

Not done yet (needs the owner's "go"): the daily 5. Proposed: once a day add 5 new phrase + place searches (phrases from the 15 winning phrases, places from all 36 states and FCT with the ways to write them in the Excel sheet "States"), skipping any pair already stored or blacklisted; run each on all 5 platforms with the 1 week window; a real lead on any platform makes it a winner; none on any platform blacklists it (kept, not deleted, with an Unblacklist button later); winners run once a day.
Checked: `tsc` (one old error in `business.test.ts`), `npm test` 115 pass and 1 old failure (`bonus.test.ts`).
