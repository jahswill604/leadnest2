# LeadNest HANDOFF 116 (15 December 2026): Business plan, chunk 2 of 4 (app code)

Repo `jahswill604/leadnest2`. Branch `110b-business-plan-code`, stacked on `110a-business-plan-database` (PR for 110a may still be open). Feature note: `docs/features/110b-business-plan-code.md`. Read Handoff 115 first, then 114 for the project summary.

## Owner decision (unchanged)
Free 1 niche. Pro up to 3 niches, N5,000 a month (the 14-day trial gives Pro). Business any number of niches, N10,000 a month (start price). The owner account has super power: unlimited niches, everything allowed. Prices assumed monthly, in naira (confirm).

## Built in 110b
- `lib/plans.ts`: Business plan type and limits, `BUSINESS_PRICE_NAIRA`, `BUSINESS_DAYS`, `isPaidPlan`, `screenNicheLimit`.
- `lib/niche-settings.ts`: limit follows the plan; the owner and Business are no longer capped at 3.
- Preferences page and editor: unlimited words and cap 99 on screen.
- Settings page: Edit preferences goes straight to the editor; plan label and plan card know Business and the owner.
- Tests added or updated (`lib/plans.test.ts`, `lib/niche-settings.test.ts`).

## Tested
NOT run by anyone: `npm test`, `npx tsc --noEmit`, `npm run build`, a phone test. The Vercel build of this branch has not been checked.

## Known issues
- Nobody is on Business yet. Do NOT set anyone to Business before 110d.
- The dashboard "ended" screen says Pro for an ended Business plan (110c).
- Settings still shows the Pro card to Free people; the three cards come in 110c.
- `app/onboarding/actions.ts` and `components/OnboardingWizard.tsx` are still dead code to delete later (Handoff 114).
- The owner still needs to fill name, business name, area, phone and one social link to finish onboarding. The 9 niches now pass.

## Next steps
1. Check the Vercel build for this branch is green; run the tests in a real environment.
2. 110c: plan screen with three cards (Free, Pro, Business) on onboarding and Settings, Pricing and FAQ copy, dashboard ended screen wording.
3. 110d: Paystack two prices in test mode, webhook sets `pro` or `business`.
