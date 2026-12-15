# LeadNest HANDOFF 119 (15 December 2026): chunks 110a to 113 are live

Repo `jahswill604/leadnest2`. Site https://leadnest2-lk9j.vercel.app. Supabase project `leadnest` (`ppnarptiwftdgkwstklt`).

## State
- Pull requests #21, #22 and #23 are merged into `main`. The production deployment of #23 (commit 76cb636) is READY.
- Migrations `business_plan`, `open_locations` and `listing` are applied.
- On the same code before merging: `tsc --noEmit` clean, 302 of 302 tests pass, `next build` passes with the Google font stubbed locally.
- NOT done: phone test, a Business payment, opening the live site after the deploy.

## What is new
- Business plan: 10,000 naira for 30 days, any number of niches. Paystack takes both prices.
- State and city choice on onboarding and in Settings, limited to listed cities.
- Admin > Listing: list, unlist or ignore niches; list or unlist cities.
- Owner switches: "See every niche" and "See every city".

## Test checklist (phone)
1. Admin > More > Listing opens and shows niches and cities.
2. Turn "See every city" on. Dashboard shows leads from all cities and a City filter. Turn it off.
3. Turn "See every niche" on. Unlisted niches appear on your dashboard. Turn it off.
4. List Lagos (state Lagos). With a normal test account: Settings > Edit preferences > pick Lagos. Only Lagos leads show. Unlist Lagos after.
5. List an unlisted niche. It appears in the test account's niche choices. Unlist it after.
6. New account: onboarding step 2 state and city, then the plan step shows Free, Pro and Business.
7. Business payment with a test account, ONLY if PAYSTACK_SECRET_KEY on Vercel is a test key (starts sk_test). Settings then shows "Business until" a date.

## Must fix before real customers
- `.env.production` in this PUBLIC repo contains the Clerk secret key (a test key). Roll it in Clerk, set the new one on Vercel, remove it from the file.
- Clerk still uses test keys.

## Not built
- Waitlist for "coming soon" states.
- Cleanup of dead code (`components/OnboardingWizard.tsx`, `saveOnboarding`).

## Next step
Run the checklist and report each number that fails. Then roll the key.
