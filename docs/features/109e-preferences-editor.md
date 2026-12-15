# Feature 109e: preferences editor in Settings (Handoff 108, chunk 5 of 7)

Branch `109e-preferences-editor`, stacked on `109d-gate-and-empty-states`.

## What it does
- New page `/dashboard/settings/preferences`: one page to change niches, neighborhoods and lead strength (component `components/PreferencesEditor.tsx`). Same owner rules as the old wizard: only hot or hot and warm; freshness fixed at 28 days; city fixed; Free 1 niche (second tap opens the "Free includes 1 niche" panel, last niche can not be removed); trial or paid Pro up to 3.
- New server action `savePreferences` (`app/dashboard/settings/preferences-actions.ts`): UPDATE only (never creates a profile), refused unless onboarding is finished and a plan is chosen, never touches `onboarding_completed`, the plan, its dates or the step. The niche limit is read from the saved plan.
- New pure rules in `lib/niche-settings.ts` (`cleanPreferences`, `preferenceNicheLimit`) with 6 tests in `lib/niche-settings.test.ts`.
- `/onboarding` now sends a finished person to the editor (`redirect`). The Settings "Edit preferences" button still points at `/onboarding` and gets there through that redirect (one extra hop; point it straight at the new page in the next Settings change).

## Not done on purpose
- `components/OnboardingWizard.tsx` and the `saveOnboarding` action in `app/onboarding/actions.ts` are now unused. Delete them in a clean-up commit once the build and tests are green (the GitHub push tool can not delete files; use the delete tool or git).

## Not tested
No test, `tsc` or build was run by the author (GitHub connector only). Check the Vercel preview build, run `npm test`, then try the page on a phone: change a niche, add a neighborhood, switch strength, save, and reopen.
