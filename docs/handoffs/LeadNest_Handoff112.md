# LeadNest HANDOFF 112 (15 December 2026): Handoff 108 plan, chunk 4 of 7 built (gate and empty state)

Repo `jahswill604/leadnest2`. Branch `109d-gate-and-empty-states`, stacked on `109c-plan-screen`, then `109b-onboarding-screens`, then `109a-onboarding-database`. Feature note: `docs/features/109d-gate-and-empty-states.md`. Read Handoffs 109, 110 and 111 first. No pull requests are open for 108 or 109. Nothing is merged to `main`.

## Built
- The blocking gate (`app/dashboard/layout.tsx`): everything under /dashboard opens only when `onboarding_step` is 5 AND `plan_chosen_at` is set. Otherwise the person is sent to /onboarding. The rule is `needsOnboarding()` in `lib/onboarding-gate.ts`. `onboarding_completed` is no longer used by the gate. A failed profile read still fails open.
- Existing accounts: all go through the new steps once (old finishers are at step 1). Pro accounts (108 trial, paid, owner) show "Your plan is set" at step 3. Free accounts must choose the trial or Pro.
- "No leads yet" screen (`app/dashboard/page.tsx`): "You are all set", the niches and city we look for, and on a free trial "N days left" (`trialDaysLeft()`). No niches sends the person to /onboarding.
- `lib/onboarding-gate.test.ts`: 5 tests.

## Tested
NOTHING was run (GitHub connector only). The 5 new tests are written but not run. Not run: `npm test` (last known: 268 pass on 109b), `npx tsc --noEmit`, `npm run build`, any browser or phone test, live Supabase. The screens have never been seen by anyone. FIRST THING NEXT SESSION on `109d-gate-and-empty-states`: `npm test`, `npx tsc --noEmit`, `npm run build`, fix what they show, then look at the plan cards and the empty screen on a phone.

## Do not merge or apply yet
Both migrations (`20261215050000`, `20261215060000`) are NOT applied. Deploy order matters: if this code is live BEFORE the migrations, the gate read errors and fails open (nobody is blocked) and the new onboarding page says it could not load. Apply both migrations and deploy 109a, 109b, 109c, 109d together, in that merge order.

## Decisions to confirm with the owner
1. The gate is a full-page redirect to the onboarding, not a pop-up over the dashboard. Handoff 109 said "blocking pop-up". Existing accounts also have to fill name and about-you before the plan step, because every detail is required. Say so if he wants the plan step shown first for old accounts.
2. "Feed empty states": only the "no leads yet" screen was changed. Handoff 108 itself is not in the repo (`docs/handoffs` has 109, 110, 111 but no 108), so the rest of its empty-state list is unknown. Saved page and Settings were not touched.
3. Accounts that already got a 108 trial count as having chosen. To show them the choice, set `plan_chosen_at` to null for those rows after the migration.

## Known limits
- The gate is a screen gate. Server actions in /dashboard (save, hide) are not behind it, and neither are the public pages and /admin.
- The Paystack webhook adds 30 days to a still-running trial end. Confirm this is wanted.
- Confirm the owner row is `plan = 'pro'` in Supabase before applying the migration.

## Next: chunks 5 to 7
Chunk 5 replaces the old wizard (editing niches from Settings). Chunks 6 and 7: see Handoff 108 (ask the owner for the file, it is not in the repo).

## Still open
Paystack: secret key in Vercel, webhook URL, migration `20261215030000_pro_payments.sql` applied? One real test payment returning to `/onboarding?pay=done` before merging.
