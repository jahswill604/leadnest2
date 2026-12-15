# Feature 110b: Business plan, app code (chunk 2 of 4)

Builds on 110a (database). Chunks: 110a database, 110b app code (THIS), 110c plan screen and Pricing/FAQ copy, 110d Paystack two prices.

## What changed
- `lib/plans.ts`: `Plan` now `free | pro | business`. `nicheLimit`: Free 1, Pro 3, Business any number, Pro with no end date any number. `effectivePlan` and `proEnded` handle Business. New: `BUSINESS_PRICE_NAIRA` (10,000), `BUSINESS_DAYS`, `isPaidPlan`, `screenNicheLimit` (any number shows as 99 on screens).
- `lib/niche-settings.ts`: `preferenceNicheLimit` follows the plan (owner, Business and Pro with no end date: any number). The old cap of 3 is gone because the database now allows it (110a).
- Preferences page and editor: use `screenNicheLimit`; words change when there is no cap.
- Settings: "Edit preferences" goes straight to `/dashboard/settings/preferences`; plan label and card know Business and the owner ("Owner (everything unlocked)").
- Tests: new `lib/plans.test.ts`; `lib/niche-settings.test.ts` updated for the new limits.

## Not changed on purpose
- `app/onboarding/flow-actions.ts` and `app/onboarding/page.tsx`: they already used `nicheLimit` and treated the owner as unlimited, so they work with the new rules (the owner's Finish failure was the database rule, fixed in 110a).
- Dashboard ended screen (`app/dashboard/page.tsx`): an ended Business plan shows the Pro wording. Fixed in 110c.
- Paystack webhook and buttons: still Pro only (110d). Nobody can get Business yet.
