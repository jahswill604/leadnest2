# Feature 109d: the blocking gate and the "no leads yet" screen

Date: 15 December 2026. Handoff 108, chunk 4 of 7. Stacked on `109c-plan-screen` (then 109b, 109a). NOT merged, migrations NOT applied.

## The gate (app/dashboard/layout.tsx)
Every page under /dashboard now opens only when BOTH are true:
- `profiles.onboarding_step` is 5 (the 4 steps are finished), and
- `profiles.plan_chosen_at` is set (the free trial or Pro was chosen; only the server can set it).
Otherwise the person is sent to /onboarding, which shows the furthest step they reached (a person with no plan choice lands on or before the plan step, and can not go past it without choosing).
The rule is the function `needsOnboarding()` in `lib/onboarding-gate.ts`. It does NOT look at `onboarding_completed` any more. A missing profile row counts as "not finished". If the profile read itself fails, the page still shows (fails open, same as before).

## Who this affects
- New accounts: they never see the dashboard before finishing the 4 steps and choosing a plan.
- Existing accounts, including ones that finished the OLD onboarding: `onboarding_step` is 1 for them, so they go through the new steps once (their niches are pre-selected, capped at 3). This is what 109b's page already does.
- Existing accounts with Pro (a 108 trial, a paid Pro, the owner) were backfilled with `plan_chosen_at` by migration 050000, so for them step 3 reads "Your plan is set".
- Existing Free accounts have no `plan_chosen_at`, so they must pick the trial or Pro at step 3.
The gate is a full-page redirect to the onboarding, not a pop-up on top of the dashboard.

## The "no leads yet" screen (app/dashboard/page.tsx)
When onboarding is done but no lead matches yet: "You are all set", what we are looking for (the niches, up to 3 named), the city, and on a running free trial "Your free trial is running: N days left" (`trialDaysLeft()`). A person with no niches is sent to /onboarding to choose them. The other states were already there and are unchanged: trial ended, could not load, no match for the filters.

## Tests
`lib/onboarding-gate.test.ts`: 5 tests (the gate rule, no profile, the old flag ignored, days left rounding up, days left null for paid Pro / owner / free / ended). WRITTEN BUT NOT RUN. Nothing was compiled or built (GitHub connector only): run `npm test`, `npx tsc --noEmit`, `npm run build` on this branch first.

## Not changed
- Server actions in /dashboard (save, hide) are not behind the gate. It is a screen gate, not a database lock.
- /admin and the public pages have no gate.
- Saved page and Settings empty states were not touched.

## Deploy order matters
The gate reads `onboarding_step` and `plan_chosen_at`. Deploy this code BEFORE the migrations are applied and the read errors, the gate fails open (nobody is blocked) and the new onboarding page says it could not load. Apply both migrations (050000, 060000) and deploy 109a to 109d together.
