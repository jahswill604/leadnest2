# 078 X posts about other states are kept, hidden from users (2026-12-13)

## Why
The owner wants to search other states later without redoing research. About 244 X posts a day were rejected as "not Port Harcourt" and thrown away (they stayed only as a short text copy in `rejected_items`).

## What changed
- New `lib/engine/cities.ts`: `detectCity(text)` returns the one other Nigerian city a post names (Lagos, Abuja, Ibadan and about 20 more), or null when it names none or two different cities.
- `parseXPost` in `lib/engine/social.ts` takes an optional `city` (used with `cityKnown`). Without it nothing changes: the city is Port Harcourt.
- `runXSlice` in `lib/engine/social-run.ts`: when a post is rejected only as "not Port Harcourt" and `detectCity` finds one other city, it runs the same checks again with that city (same rules, same AI intent check). If it passes, it is stored in `leads` under that city (clear or unclear), and the log says "KEPT for <city>". If not, it is rejected as before.
- These posts do not count as saved Port Harcourt leads and do not promote or demote a search.
- Test file `lib/engine/cities.test.ts`.

## Why users do not see them
`app/dashboard/page.tsx` only reads leads where `city` equals the user's profile city (Port Harcourt by default; feature 038). Not checked: whether onboarding or settings lets a user pick another city. If it does, those users would see leads for that city.

## What did not change
Market Square (it already keeps every city), the 24 hour rule, the 28 day life, credits, the search queries.

## Honest limits
- Only posts that name one other city in their text are kept. A post with no city in the text is still rejected, because there is nothing to file it under.
- The searches still contain "Portharcourt", so few other-state posts will come in. To really cover other states, new searches for those states are needed (next step, uses credits).

## Status
Pushed to `main`. Not type-checked, not tested, not deployed-checked. Run `npm test` and a build first.
