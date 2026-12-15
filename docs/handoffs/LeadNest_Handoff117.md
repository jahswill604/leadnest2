# LeadNest HANDOFF 117 (15 December 2026): Business plan, chunk 3 of 4 (plan cards and copy)

Repo `jahswill604/leadnest2`. Branch `110c-three-plan-cards`, stacked on `110b-business-plan-code`, then `110a-business-plan-database`. Feature note: `docs/features/110c-three-plan-cards.md`. Read Handoffs 115 and 116 first.

## Owner decision (unchanged)
Free 1 niche. Pro up to 3 niches, N5,000 a month (the 14-day trial gives Pro). Business any number of niches, N10,000 a month (start price). The owner account has super power. Prices assumed monthly (30 days), in naira (confirm).

## Built in 110c
- `lib/plan-copy.ts`: plan points typed once; `BUSINESS_OPEN = false`.
- Onboarding step 3: Business card with a disabled "Opens soon" button.
- Settings plan card: Business block for everyone not on Business (not the owner).
- Pricing page with three cards; FAQ and "Choose your niche" step text read from `lib/plans.ts`.

## Status
- 110a migration applied to Supabase (business_plan). 110a, 110b and 110c are on branches, not merged. No pull requests are open for 110b and 110c.
- Vercel build of 110b commit d1e119a is READY. The 110c build has not been checked.
- NOT run by anyone: `npm test`, `npx tsc --noEmit`, a phone test.

## Known issues
- Nobody can buy Business. Do NOT set anyone to Business before 110d.
- Dashboard ended screen says Pro for an ended Business plan (fix in 110d).
- The owner still needs to fill name, business name, area, phone and one social link to finish onboarding.
- Pricing and Business copy promise nothing that is not built (alerts and more cities are marked coming soon).
- Dead code still to delete: `components/OnboardingWizard.tsx`, `saveOnboarding` in `app/onboarding/actions.ts`, the `onboarding-draft` session key.

## Next steps
1. Check the Vercel build of this branch; run the tests in a real environment.
2. 110d: Paystack two prices (test mode first). `startProPayment` takes a plan; webhook checks the amount per plan and sets `pro` or `business` with the end date; Business card and Settings get a Pay button; flip `BUSINESS_OPEN` to true; dashboard ended screen wording; test payments for both plans.
3. Before merging: merge 110a to 110d in order; owner decisions from Handoff 114; Paystack checks.
