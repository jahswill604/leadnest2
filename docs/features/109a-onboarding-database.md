# Feature 109a: database for the new onboarding and the chosen plan

Date: 15 December 2026. Handoff 108, chunk 1 of 7. Migration: `supabase/migrations/20261215050000_onboarding_plan_choice.sql`.

## Owner's decisions built into this
- Every account, new or old, must CHOOSE the 14-day free trial or Pro before using the app. No trial is given by default any more.
- The trial starts only when the person chooses it. Dates come from the database clock.
- All details are required: name, business name, city, phone or WhatsApp. (Builder's call: plus at least one social link or website, because requiring all five social accounts would block people who do not have them.)
- After the trial ends with no payment the feed locks; saved leads stay (app work, chunk 4).

## What the migration does
- New `profiles` columns: `full_name`, `phone`, `instagram_url`, `x_url`, `facebook_url`, `tiktok_url`, `website_url`, `onboarding_step` (1 name, 2 about you, 3 plan, 4 niches, 5 finished), `plan_chosen_at`, `trial_started_at`. `business_name`, `city` and `niches` already existed.
- Check constraints: step is 1 to 5; text lengths are capped; step 5 is refused unless name, business name, city, phone, one social link or website, a chosen plan and 1 to 3 niches are all there.
- The plan trigger `profiles_enforce_plan` is replaced. A new profile is Free with no dates (the automatic trial of feature 108 is gone). The browser can never set the plan, plan end, trial dates or `plan_chosen_at`. When the server sets Pro (Paystack webhook, owner by hand) the choice is stamped. Niche limits: trial or paid Pro 3, Free or ended 1, owner (Pro with no end date) any number.
- New function `start_trial(user_id)`: the only way a trial begins. Only the service role can run it. It refuses a second trial and refuses a person already on Pro, and sets plan, trial start, trial end and plan end from `now()` plus 14 days. It creates the profile row if it is missing.
- Backfill: accounts already on Pro (a 108 trial, a paid Pro, the owner) count as having chosen, and a 108 trial counts as that account's one trial. Free accounts have no choice saved, so chunk 4 will block them with the plan choice.

## Tested
26 checks passed against an in-memory Postgres (PGlite) with the real earlier migrations applied first, then this one applied twice. They cover: the backfill; the browser cannot grant or change a plan or trial; the browser cannot call `start_trial`; Free 1 niche, trial 3, 4th refused, owner any number; one trial only; ended trial cannot restart; step 5 needs everything; length limit.
NOT run: the migration on the live Supabase project, `tsc`, the Vercel build. PGlite is not Supabase: no RLS policies and no Clerk JWT were part of the test.

## Do not apply yet
Apply this migration only after chunks 2 to 4 are deployed. Until then the live onboarding (`app/onboarding/actions.ts`) assumes "no profile = trial", so a new person would be Free with 1 niche and could not finish.

## App code that must change in later chunks
- `app/onboarding/actions.ts`: stop treating "no profile" as Pro; use the new fields; save `onboarding_step` after each step.
- `lib/plans.ts`: the comment that says every new account starts a trial is no longer true.
- The gate must use `onboarding_step = 5` and `plan_chosen_at`, not `onboarding_completed`.
- The trial route must call `start_trial` with the admin client.
