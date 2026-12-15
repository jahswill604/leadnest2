# LeadNest HANDOFF 111 (15 December 2026): Handoff 108 plan, chunk 3 of 7 built (plan screen)

Repo `jahswill604/leadnest2`. Branch `109c-plan-screen` (tip `0cbb02a`), stacked on `109b-onboarding-screens`, stacked on `109a-onboarding-database`. Feature note: `docs/features/109c-plan-screen.md`. Read Handoff 109 (chunk 1) and Handoff 110 (chunk 2) first.

## Built
- Step 3 of the onboarding is the real plan screen (`components/OnboardingFlow.tsx`): the 14-day free trial card (highlighted) and the Pro card (price from `lib/plans.ts`, "Pay for Pro"). No way past the step without choosing.
- `startTrial()` in `app/onboarding/flow-actions.ts`: needs `onboarding_step` of 3 or more, calls `start_trial(user_id)` with the admin client, then saves step 4.
- `startOnboardingProPayment` in `app/dashboard/settings/pay-actions.ts` shares the payment start with the Settings button and returns Paystack to `/onboarding?pay=done`.
- After paying: "Confirming your payment...", the page asks the server every 2.5 seconds for about 30 seconds, then moves to step 4 by itself once the plan shows. After 30 seconds a "Check again" button.
- `components/onboarding-plan.css`, `lib/plans.ts` top comment, `docs/features/109c-plan-screen.md`.

## Tested
NOTHING was run (GitHub connector only): no `npm test`, `tsc`, `next build`, browser, live Supabase or Paystack payment.

## Do not merge or apply yet
Both migrations (`20261215050000`, `20261215060000`) are NOT applied. Merge 109a, 109b, 109c, 109d and apply both migrations only when everything is checked, in one go.

## Things to know
- The Paystack webhook adds 30 days to the CURRENT end date if Pro is still running, so a person who starts the trial and then pays gets the trial end plus 30 days. Check this is wanted.
- Confirm the owner row is `plan = 'pro'` in Supabase before applying the migration.
- Paystack: secret key in Vercel, webhook URL, migration `20261215030000_pro_payments.sql` applied? One real test payment returning to `/onboarding?pay=done` before merging.
