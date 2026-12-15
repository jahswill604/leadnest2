# LeadNest HANDOFF 113 (15 December 2026): review of chunk 4 (gate), two small fixes pushed, decision 3 corrected

Repo `jahswill604/leadnest2`. Branch `109d-gate-and-empty-states`, stacked on `109c-plan-screen`, then `109b-onboarding-screens`, then `109a-onboarding-database`. Plan: Handoff 108 (NOT in the repo, ask the owner for it). Read Handoffs 109, 110, 111, 112 first. Nothing is merged to `main`. No pull requests are open for 108 or 109.

## Project in one paragraph
LeadNest is a lead-alert web app for Port Harcourt, Nigeria (Next.js, Clerk for sign-in, Supabase for data, deployed on Vercel at leadnest2.vercel.app). It shows people real buyer requests (leads) found by an engine, filtered by the niches and area they follow. The owner (Clyde) is phone-only and dictates; he wants plain short words, best practice first with one line on why, every finished chunk pushed to GitHub at once, and a handoff after every feature. Full history: `docs/PROJECT_HISTORY.md`, `docs/BUILD_PLAN.md`, `docs/WORKFLOW.md` (how to work exactly like the previous AI), `docs/DESIGN_SYSTEM.md`.

## The 108 plan (7 chunks) and where it stands
1. 109a database migration (built, NOT applied)
2. 109b onboarding screens, 4 steps (built, never run)
3. 109c plan screen: 14-day free trial or Pro by Paystack (built, never run)
4. 109d blocking gate and "no leads yet" screen (built, never run)
5. Replace the old wizard with a niche editor in Settings (NEXT)
6. and 7. See Handoff 108 (not in the repo, ask the owner)

## What this session did (review only, then two small fixes)
I read the branch through the GitHub connector: `lib/onboarding-gate.ts`, its test, `lib/plans.ts`, `app/dashboard/layout.tsx`, `app/dashboard/page.tsx`, `app/onboarding/page.tsx`, `components/OnboardingFlow.tsx`, and the migration `20261215050000_onboarding_plan_choice.sql`. The 5 tests in `lib/onboarding-gate.test.ts` trace correctly by hand. No logic fault found in `needsOnboarding()`, `trialDaysLeft()` or the empty screen.

Pushed in this commit:
- `app/dashboard/layout.tsx`: the gate now reads the profile with `.eq("user_id", userId)` (as the dashboard page already does) instead of relying only on row level security. Why: if any admin policy ever lets one person read several profile rows, `.maybeSingle()` errors and the gate would fail open for that person.
- `app/onboarding/page.tsx`: the old edit wizard now shows only when `needsOnboarding(p)` is false. A profile at step 5 with no chosen plan opens the new flow at the plan step (step 3). Why: the gate and this page now use one rule, so they can never disagree and loop. The database already refuses step 5 without a chosen plan, so this is a safety guard, not a live bug.

## Correction to Handoff 112, decision 3
Handoff 112 said: to show the choice to accounts that already got a 108 trial, set `plan_chosen_at` to null. That does NOT work:
- On a row at step 5 the database check `profiles_finished_needs_details_check` refuses a null `plan_chosen_at`.
- On a row at step 1 it is allowed, but those rows keep `trial_started_at`/`trial_ends_at`, and `start_trial()` refuses a second trial ("already used its free trial"). The plan screen would show a trial button that fails.
- Best practice: keep them counted as having chosen (the current behaviour). If the owner wants them to see a choice, build that as its own chunk (show Pro only, no trial button).

## Tested
NOTHING was run (GitHub connector only; the sandbox has no network). Still not run: `npm test` (last known 268 pass on 109b), `npx tsc --noEmit`, `npm run build`, any phone test, live Supabase. The Vercel preview build of this branch is the cheapest check: confirm it is green in Vercel.

## Decisions still waiting for the owner
1. The gate is a full-page redirect to onboarding, not a pop-up (Handoff 109 said "blocking pop-up"). Old accounts also fill name and about-you first because every detail is required.
2. Only the "no leads yet" screen was changed. The rest of Handoff 108's empty-state list is unknown (file not in repo). Saved page and Settings untouched.
3. Accounts with a 108 trial stay counted as having chosen (see correction above).

## Known limits
- The gate is a screen gate. Server actions in /dashboard (save, hide), public pages and /admin are not behind it.
- The Paystack webhook adds 30 days to a still-running trial end. Confirm this is wanted.
- Confirm the owner row is `plan = 'pro'` in Supabase before applying the migration.
- The "You are all set" screen also shows for someone whose leads are all hidden by "Not relevant" (wording only).

## Do not merge or apply yet
Both migrations (`20261215050000`, `20261215060000`) are NOT applied. Apply both and deploy 109a, 109b, 109c, 109d together in that merge order. Code live before the migrations means the gate read errors and fails open, and the new onboarding page says it could not load.

## Still open (Paystack)
Secret key in Vercel, webhook URL, migration `20261215030000_pro_payments.sql` applied? One real test payment returning to `/onboarding?pay=done` before merging.

## Next steps, in order
1. Confirm the Vercel preview build of `109d-gate-and-empty-states` is green. Run `npm test`, `npx tsc --noEmit`, `npm run build` in a real environment, fix what shows, then look at the plan cards and the empty screen on a phone.
2. Chunk 5: the niche editor in Settings that replaces the old `OnboardingWizard` (editing mode). Keep the same rules: Free 1 niche, trial or paid Pro 3, owner any number.
3. Ask the owner for Handoff 108, then chunks 6 and 7.
4. Before merging: owner decisions above, Paystack checks, apply both migrations, merge 109a to 109d in order.

## How to work (same as the previous AI)
- One chunk at a time. Push to GitHub immediately when a chunk is done (branch `109x-...`, stacked on the one before). `push_files` replaces whole files, so read a file again before rewriting it.
- After every feature: update the handoff (kept in this repo under `docs/handoffs`, one new numbered file each time) and attach it in the chat as a download, because the owner cannot open GitHub files in the chat.
- Manage token credit: read only the files you need, do not re-read files already in context, push several files in one commit, keep replies short. Other AI agents continuing this project must do the same.
- Best practice first, with one line on why. Say plainly what was not run. Separate "what I did" from "what only you can do".
