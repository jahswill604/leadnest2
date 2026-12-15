# Feature 109b: the new 4 step onboarding screens

Date: 15 December 2026. Handoff 108, chunk 2 of 7. Stacked on branch `109a-onboarding-database` (needs its migration).

## What the person sees
One thing per screen, a progress bar ("Step 2 of 4") and a Back button on every step after the first. There is no Skip: every answer is needed.
1. **Your name.**
2. **About you and your business.** Business name, your city or area, phone or WhatsApp, and at least one of Instagram, X, Facebook, TikTok or website. A username (`@shop`), a bare name or a full link all work; they are saved as a clean `https://` link. A missing `https://` on the website is added.
3. **Choose your plan.** PLACEHOLDER in this chunk. The real cards (free trial, Pro) are chunk 3. A person who has not chosen cannot pass this step (the Continue button is off and the server refuses).
4. **Choose your niches.** Up to 3, with "2 of 3 chosen". A 4th tap is blocked with a short message. At least 1 is needed. The owner account sees no limit.
Finish sends the person to the dashboard.

## How it saves
Each Continue calls a server action (`app/onboarding/flow-actions.ts`) that saves that step and moves `profiles.onboarding_step` forward (never back). A person who leaves comes back to the furthest step with their answers filled in. The actions read the user from the session, run the same checks as the screen (`lib/onboarding-fields.ts`) and never write the plan, its dates or the trial. The final step is checked by the database (step 5 needs every answer, a chosen plan and 1 to 3 niches).

## Which screen shows
`app/onboarding/page.tsx`: onboarding_step below 5 or no profile = the new flow (this includes people who finished the old onboarding: they go through it once, their niches pre-selected, capped at 3). onboarding_step = 5 = the old 3 step wizard, kept only for editing answers from Settings until chunk 5. If the profile cannot be read the page says so and asks for a refresh; nobody skips the steps by a failed read.

## Decision: the person's own city is a separate column
`profiles.city` drives the dashboard (`.eq("city", city)`), so it stays "Port Harcourt". The "city or area" answer goes in a new column `business_area` (migration `20261215060000_profile_own_area.sql`, which also changes the step 5 check from `city` to `business_area`). Do not write the typed city into `profiles.city`.

## Tested
- `lib/onboarding-fields.test.ts`: 6 tests, all pass. A first run found a real bug (numbers starting with "(" were refused); fixed. `npm test`: 268 pass.
- Database: 28 checks against an in-memory Postgres (PGlite), including the new migration applied twice and "city alone does not finish onboarding".
- `tsc --noEmit`: clean. `next build`: passes, with Google Fonts mocked (this sandbox blocks the font download) and placeholder keys.
NOT done: no browser or phone test, no live Supabase or Clerk, no Vercel preview. The screens have never been looked at. The layout CSS (`components/onboarding-flow.css`) is new and unreviewed on a phone.

## Not changed
The dashboard gate still uses `onboarding_completed` (chunk 4). The trial and Pro buttons are chunk 3. `OnboardingWizard.tsx` and `actions.ts` (the old save) are untouched.
