# LeadNest HANDOFF 109 (15 December 2026): Handoff 108 plan, chunk 1 of 7 built (database)

Repo `jahswill604/leadnest2`. Plan: Handoff 108. Feature note: `docs/features/109a-onboarding-database.md`.

## Owner decisions this turn
- Existing accounts: a blocking pop-up the moment they open the app. They must pick the 14-day free trial or Pro and can do nothing else first. Pro goes to Paystack; the trial starts counting when they choose it.
- Every detail is required (name and the other information). Builder's call: business name, city, phone or WhatsApp and at least ONE social link or website (not all five). Tell the owner if he wants something else.
- After the trial ends with no payment: lock the feed, keep saved leads.

## Built
Chunk 1 only: migration `20261215050000_onboarding_plan_choice.sql` (new profile columns, step and detail checks, new plan trigger, `start_trial()` function, backfill). Details are in the feature note.

## Tested
26 checks against an in-memory Postgres, all passed. NOT run: the migration on the live Supabase project, `tsc`, the Vercel build. The migration is committed but NOT applied. Do not apply it before chunks 2 to 4 are deployed.

## Found while reading the repo (the plan file was out of date)
- The repo was already at feature 108b: a trigger gives every NEW profile a 14-day trial, and Settings already shows a trial card. The plan said the trial was not built. This migration replaces that automatic trial with the owner's "choose first" rule.
- Accounts that already got a 108 trial are counted as having chosen and as having used their one trial. If the owner wants them to see the choice pop-up too, set `plan_chosen_at` to null for those rows (they still have their trial dates).
- `HANDOFF.md` in the repo is still at Handoff 97.

## Next: chunk 2
Onboarding screens, steps 1 to 4 (name; about you with all fields required, no skip; plan; niches max 3), progress bar and back button, saving `onboarding_step` after every step. Then chunk 3 (plan screen, trial route calling `start_trial` with the admin client, Pro to Paystack) and chunk 4 (the blocking gate for new and existing accounts, empty states).

## Still open from the plan
Paystack: is the secret key set in Vercel, the webhook URL set, and migration `20261215030000_pro_payments.sql` applied? Pro payment cannot work until these are done.
