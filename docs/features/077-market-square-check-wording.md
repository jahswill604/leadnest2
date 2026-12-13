# 077 Market Square check wording (2026-12-13)

## Why
The log said "35 saved pages were not in your leads; 21 added to Unclear" on every round. A database check showed nothing was lost and nothing new was added:
- 20 of the 36 flagged pages were already in `leads` under their x.com link (the check looked for the Market Square link).
- 1 more had the same text as an existing lead.
- 15 were older than 28 days, which the rules never keep.
The database trigger `skip_duplicate_lead` skipped the duplicates on purpose, so "21 added" counted tries, not saves.

## What changed
`reconcileMarketSquare` in `lib/engine/held.ts` now:
- reads back which rows were really inserted (`.select('source_url')` on the upsert),
- returns that number,
- logs three numbers: added, skipped on purpose (already kept under another link or deleted by the owner), and not kept (older than 28 days, or no text or date).
A warning comment at the top of the file tells the next agent the "missing by link" result is not a lost lead.

## What did not change
Which posts are saved, the 28 day rule, the triggers, the search rules, credits.

## Status
Pushed to `main`. Not type-checked, not tested, not deployed-checked. Run `npm test` and a build first.
