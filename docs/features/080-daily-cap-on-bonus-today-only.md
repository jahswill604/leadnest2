# 080 Daily credit cap back on, extra credits for today only

Date: 2026-12-13. Owner decision (Clyde).

## Why
The daily cap was switched off in code on 12 December (`NO_DAILY_CAP = true`). The admin screen then showed "Left 0" after Add credits, which meant nothing. The owner wants Add credits to raise the daily cap so he can run more searches, including later searches for other niches and states.

## What changed
- `lib/engine/budget.ts`: `NO_DAILY_CAP` is now `false`. The cap works again: today's allowance (own + extra) minus credits spent decides what each source may still spend. Add credits raises today's allowance at once.
- Extra credits are for TODAY ONLY. The carry-over of unused extra credits into tomorrow was removed (`carriedIn`, `setCarry` and the `carry` value are gone). Tomorrow starts from its own allowance, worked out from what the Firecrawl keys still hold. The database column `credit_allowance.carry_bonus` still exists but is no longer read.
- `app/admin/credit-panel.tsx`: no carry switch. It shows own + extra = total, used, left. When left is 0 it says searches are waiting. Text says extra credits are for today only.
- `app/admin/credit-actions.ts`: `carryBonusAction` removed.
- `app/admin/page.tsx`: the `carry` prop is no longer passed.

## Things to know
- The cap is per source. Websites (Market Square and the sites job) may use at most half of the day (`WEBSITES_SHARE = 0.5`); social (X and other platforms) gets the rest. Added credits are shared the same way.
- On 13 December 773 credits were already spent against an allowance of 131 + 600 extra = 731, so with the cap on, searches wait until the owner adds more credits or the next UTC day begins.
- Not done here (proposed for later): a reserved share for the winners, a separate budget for new-niche tests, spend counted by purpose, and a ceiling from the real key balance.

## Not checked
- `npm test`, type check and `next build` were not run for this change. Search for other files that import `setCarry`, `carryBonusAction` or `budget.carry` could not be run with the tools available in chat; the build will show any that remain.
- How the engine behaves on the live site when the cap reaches 0 and then credits are added.
