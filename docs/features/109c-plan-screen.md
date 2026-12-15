# Feature 109c: the plan screen (step 3 of the new onboarding)

Date: 15 December 2026. Handoff 108, chunk 3 of 7. Stacked on `109b-onboarding-screens` (which is stacked on `109a-onboarding-database`). NOT merged to main, migrations NOT applied.

## What the person sees (step 3, "Choose your plan")
Two cards. Nothing is chosen for them, and there is no way past this step without choosing.
1. **14-day free trial** (highlighted, tagged "Recommended"): button "Start 14-day free trial, no card needed". Everything in Pro, up to 3 niches.
2. **Pro**: price and length come from `lib/plans.ts` (`PRO_PRICE_NAIRA`, `PRO_DAYS`). Button "Pay for Pro", which opens Paystack.
After a choice the person goes to step 4 (niches). A person who already chose sees "Your plan is set" and a Continue button.

## How the free trial starts
`startTrial()` in `app/onboarding/flow-actions.ts`:
- reads the user from the session, checks steps 1 and 2 are done (`onboarding_step` is 3 or more),
- calls the database function `start_trial(user_id)` with the ADMIN client (the function is granted to the service role only),
- on success moves `onboarding_step` to 4.
The database function uses its own clock, refuses a second trial and refuses a person already on Pro. Those refusals come back as clear messages. If a plan was already chosen, `startTrial()` just moves on to step 4 and starts nothing.

## How Pro payment works from onboarding
`startOnboardingProPayment()` in `app/dashboard/settings/pay-actions.ts` shares all its code with the Settings button (`startProPayment`, unchanged for the person). Only the return page differs: Paystack sends the person back to `/onboarding?pay=done` (or `?pay=unavailable` / `?pay=error` if the payment could not start).
Nothing on the page marks anyone as paid. Only the Paystack webhook sets Pro, and the 109a trigger then stamps `plan_chosen_at`.
On `/onboarding?pay=done` the screen reads the database, not the query:
- plan already chosen: moves to step 4 by itself, once (`continueFromPlan`),
- not yet (the webhook can arrive a moment after the person): "Confirming your payment..." and the page asks the server again every 2.5 seconds, about 30 seconds in all,
- still nothing after that: "Your payment is taking longer than usual" with a "Check again" button.

## Files
- `components/OnboardingFlow.tsx` (the real step 3), `components/onboarding-plan.css` (new, card styles)
- `app/onboarding/flow-actions.ts` (`startTrial`), `app/onboarding/page.tsx` (reads `?pay=`)
- `app/dashboard/settings/pay-actions.ts` (shared payment start, new `startOnboardingProPayment`)
- `lib/plans.ts`: only the top comment changed (no account starts a trial by itself any more)

## NOT done and NOT tested
This chunk was written through the GitHub connector only. NOT run: `npm test`, `tsc --noEmit`, `next build`, any browser or phone test, any live Supabase or Paystack payment. No new tests were added (the new code is server actions and screens that need Supabase and Clerk). Run `npm test`, `npx tsc --noEmit` and `npm run build` on this branch before relying on it.
Things to look at first: the card layout on a phone, a trial start against a database with migrations 050000 and 060000 applied, and one real Paystack test payment returning to `/onboarding?pay=done`.

## Still open
- Paystack: secret key in Vercel, webhook URL, and migration `20261215030000_pro_payments.sql` applied? Pro payment cannot work until these are done.
- The owner account (plan Pro with no end date) is treated as having chosen already, so it never sees the plan cards.
- Chunk 4 (blocking gate for new and existing accounts, feed empty states) is next. Merge both earlier branches and this one, and apply both migrations, only when chunk 4 is done, in one go.
