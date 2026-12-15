# LeadNest HANDOFF 114 (15 December 2026): Handoff 108 plan, chunk 5 of 7 built (preferences editor)

Repo `jahswill604/leadnest2`. Branch `109e-preferences-editor`, stacked on `109d-gate-and-empty-states`, then `109c-plan-screen`, `109b-onboarding-screens`, `109a-onboarding-database`. Feature note: `docs/features/109e-preferences-editor.md`. Read Handoffs 109 to 113 first (108 is NOT in the repo; ask the owner for it). Nothing is merged to `main`. No pull requests are open.

## Project in one paragraph
LeadNest is a lead-alert web app for Port Harcourt, Nigeria (Next.js 15, Clerk sign-in, Supabase data, Vercel hosting at leadnest2.vercel.app). It shows people real buyer requests found by an engine, filtered by the niches and areas they follow. The owner (Clyde) is phone-only and dictates: plain short words, best practice first with one line on why, every finished chunk pushed to GitHub at once, a handoff after every feature, and the handoff attached as a download in the chat. History: `docs/PROJECT_HISTORY.md`, `docs/BUILD_PLAN.md`, `docs/WORKFLOW.md`, `docs/DESIGN_SYSTEM.md`.

## The 108 plan (7 chunks)
1 database (109a), 2 onboarding screens (109b), 3 plan screen (109c), 4 gate and empty state (109d), 5 preferences editor (109e, THIS), 6 and 7 per Handoff 108 (ask the owner for the file).
All of chunks 1 to 5 are built and pushed but never run by a person. Nothing is applied to Supabase and nothing is merged.

## Built in chunk 5
- `/dashboard/settings/preferences` (page + `components/PreferencesEditor.tsx`): one page for niches, neighborhoods, lead strength. Same owner rules as the old wizard (hot or hot and warm only; 28 day freshness fixed; city fixed; Free 1 niche with the "Free includes 1 niche" panel and the last niche can not be removed; trial or paid Pro up to 3). Save goes back to Settings.
- `savePreferences` (`app/dashboard/settings/preferences-actions.ts`): UPDATE only (cannot create a profile), refused unless `needsOnboarding()` is false, never touches `onboarding_completed`, plan, plan dates or step, niche limit read from the saved plan. Best practice: a narrow action can not be abused to skip onboarding, unlike the old upsert.
- `lib/niche-settings.ts` (`cleanPreferences`, `preferenceNicheLimit`) + `lib/niche-settings.test.ts` (6 tests).
- `app/onboarding/page.tsx`: a finished person is redirected to the editor; the old `OnboardingWizard` is no longer used there.

## Tested
Vercel build of 109d commit `2879bbc` reached "Compiled successfully" and passed "Linting and checking validity of types" (the final READY state was not seen). The two earlier 109d commits were READY. The 109e commit has not been checked. NOT run by anyone: `npm test` (the 6 new tests and the 5 gate tests are written, not run), `npx tsc --noEmit`, a phone test, live Supabase.

## Do not merge or apply yet
Both migrations (`20261215050000`, `20261215060000`) are NOT applied. Apply both and deploy 109a to 109e together in merge order. Code live before the migrations: the gate read errors and fails open.

## Known issues and decisions
- Owner row: `nicheLimit` says the owner may follow any number of niches, but the database check on step 5 allows at most 3. The editor and `preferenceNicheLimit` cap the owner at 3 to match. Ask the owner if he really wants more than 3; that needs a migration change.
- The Settings "Edit preferences" button still points at `/onboarding` and reaches the editor through the redirect (one extra hop). Next time `app/dashboard/settings/page.tsx` is touched, point it straight at `/dashboard/settings/preferences` (left as is to save credit).
- Dead code to delete after build and tests are green: `components/OnboardingWizard.tsx`, the `saveOnboarding` action in `app/onboarding/actions.ts`, and the `onboarding-draft` session key. The push tool can not delete files.
- An ended Pro or trial counts as 1 niche: such a person must keep one niche to save (same as the old wizard).
- Decisions waiting for the owner (Handoff 112, with decision 3 corrected in Handoff 113): full-page gate instead of pop-up; only the "no leads yet" empty state was changed; accounts with a 108 trial stay counted as having chosen.
- Paystack: webhook adds 30 days to a running trial end (confirm); secret key, webhook URL and migration `20261215030000_pro_payments.sql` still to confirm; one real test payment returning to `/onboarding?pay=done` before merging.

## Next steps
1. Check the Vercel build of `109e-preferences-editor` is green; run `npm test`, `npx tsc --noEmit`, `npm run build` in a real environment; fix what they show.
2. Phone test: plan cards, the empty screen, the editor (change niche, add neighborhood, switch strength, save, reopen).
3. Clean-up commit: delete the dead code above and point the Settings button at the editor.
4. Get Handoff 108 from the owner, then build chunks 6 and 7.
5. Before merging: owner decisions, Paystack checks, apply both migrations, merge 109a to 109e in order.

## How to work (same as the previous AI)
- One chunk at a time, on its own branch stacked on the last. Push to GitHub immediately when done. `push_files` replaces whole files: read a file again before rewriting it.
- After every feature: add a new numbered handoff under `docs/handoffs` and attach it in the chat as a download (the owner can not open GitHub files in the chat).
- Manage token credit: read only the files you need, do not re-read files already in context, push several files in one commit, keep replies short. Other AI agents continuing this project must do the same.
- Best practice first, one line on why. Say plainly what was not run. Separate "what I did" from "what only you can do".
