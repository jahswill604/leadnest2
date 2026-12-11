# 007 Onboarding step 2: location and neighborhoods (chunk 12)
Date 2026-12-11. Commit: the one titled "Onboarding step 2" in git log.

What was made: step 2 of the onboarding wizard. A fixed city card (Port Harcourt, Nigeria) and an optional multi-select of neighborhoods. Skipping means all of Port Harcourt. A live line under the chips says "All of Port Harcourt" or "N neighborhoods selected". Continue is never blocked on this step.

Files added or changed:
- `components/OnboardingWizard.tsx` (new `areas` state, step 2 screen, draft now also stores `areas`, step 3 and 4 placeholder shows the choices so far)
- `docs/features/007-onboarding-step-2.md`, `HANDOFF.md`, `docs/BUILD_PLAN.md`

What the user sees: "Step 2 of 4". City card, then tappable neighborhood chips (same look as the niche chips), then Back and Continue.

Decisions and why:
- Neighborhoods come from the preset `AREAS` list in `lib/site.ts`, not free text. Preset names match lead areas more reliably later (chunk 31). A restored draft drops any name not in `AREAS`. A custom area input can be added later if the owner wants it.
- No new CSS: reuses `.pick-grid`, `.pick`, `.choice`, `.app-sub`. The city card is a non-clickable `div.choice.choice-on`.
- Saved to sessionStorage only. Saving to Supabase (`profiles.city`, `profiles.neighborhoods`) is chunk 15.
- Not built or run by the AI (no network). Vercel builds it.

Owner must do: open the Vercel preview on iPhone, go through steps 1 and 2, and send the Vercel log if the build fails. Open tasks in HANDOFF section 6 are unchanged.

Next: chunk 13, step 3 (budget range, what they sell, business name). It needs text inputs, so check the existing form field classes in `app/globals.css` first.
