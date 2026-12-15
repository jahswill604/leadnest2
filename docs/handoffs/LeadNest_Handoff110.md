# LeadNest HANDOFF 110 (15 December 2026): Handoff 108 plan, chunk 2 of 7 built (onboarding screens)

Repo `jahswill604/leadnest2`. Branch `109b-onboarding-screens`, stacked on `109a-onboarding-database`. Feature note: `docs/features/109b-onboarding-screens.md`. Read Handoff 109 first for chunk 1.

## Built
- New 4 step onboarding: name, about you (all required, no skip), plan (placeholder), niches (max 3). Progress bar, Back, each step saved on the server with `onboarding_step`.
- `lib/onboarding-fields.ts` (checks for name, phone, social links, website) with tests.
- `app/onboarding/flow-actions.ts` (saveName, saveAbout, continueFromPlan, saveNiches), `components/OnboardingFlow.tsx`, `components/onboarding-flow.css`.
- `app/onboarding/page.tsx` picks the new flow or, once finished, the old wizard for editing.
- Migration `20261215060000_profile_own_area.sql`: the person's own city or area goes in `business_area`, because `profiles.city` filters the dashboard and must stay Port Harcourt.

## Tested
`npm test` 268 pass (6 new). `tsc --noEmit` clean. `next build` passes (fonts mocked, placeholder keys). Database: 28 checks on an in-memory Postgres. NOT done: no phone or browser test, no live Supabase, no Vercel preview. The screens have not been seen by anyone.

## Do not merge or apply yet
Both migrations (`20261215050000`, `20261215060000`) are NOT applied. The new page needs them, and the old live onboarding needs the old trigger. Merge both branches and apply both migrations only when chunks 3 and 4 are done, in one go.

## Next: chunk 3
Plan screen in step 3: free trial card ("Start 14-day free trial, no card needed", the highlighted default) and the Pro card (price from `lib/plans.ts`, "Pay for Pro" to Paystack, feature 105 flow). Trial route: server action calling the database function `start_trial(user_id)` with the admin client, then step 4. After a Paystack payment the webhook grants Pro; the return page must land on step 4. Update the comment at the top of `lib/plans.ts` (it still says every new account starts a trial).
Then chunk 4: the blocking gate for new AND existing accounts (use `onboarding_step` and `plan_chosen_at`, not `onboarding_completed`), plus the feed empty states.

## Still open
Paystack: secret key in Vercel, webhook URL, and migration `20261215030000_pro_payments.sql` applied? Pro payment cannot work until these are done.
Accounts that already got a 108 trial are counted as having chosen. Say so if they should see the plan pop-up too.
