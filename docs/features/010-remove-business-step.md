# 010 Removed: the business details onboarding step
Date 2026-12-11. Owner decision.

**DO NOT REBUILD THIS. The owner removed it on purpose.**

What was removed: the onboarding step titled "Tell us about your business" (old chunk 13, feature 008). It had budget range, "what you sell or offer" and business name.

What the app does now: onboarding has **3 steps**: 1 niche and lead type, 2 location and neighborhoods, 3 lead temperature, freshness window and alert channels (this was step 4 and is now step 3 of 3).

Files changed:
- `components/OnboardingWizard.tsx`: step, state, validation, draft fields and helpers deleted; `TOTAL = 3`.
- `components/onboarding-fields.css`: text-field styles (`.field`, `.input`, `.money`, `.range-row`, etc.) deleted. Only the step 3 classes remain. The file keeps its old name because the GitHub tool cannot delete or rename files.
- Docs: `HANDOFF.md`, `docs/BUILD_PLAN.md`, `docs/features/008-*.md` (now a tombstone), `docs/features/009-*.md`.

Rules for any future agent:
1. Do not add a business, budget, "what you sell" or business name question to onboarding, settings or anywhere else, and do not add those inputs to the profile form.
2. Chunk 15 (save to Supabase) must NOT write `budget_min`, `budget_max`, `sells` or `business_name`. Leave them out of the upsert.
3. The four database columns `profiles.budget_min`, `budget_max`, `sells`, `business_name` still exist in the schema. They are unused. Do not drop them or write a migration unless the owner asks. (Leaving them costs nothing and avoids a risky change.)
4. This does not affect lead scoring. The "budget is stated" +15 points rule and `leads.budget` are about what a lead's post says, not about the user, and stay.
5. If an old doc, chat or handoff copy still lists chunk 13, ignore it. If you believe the owner now wants business details, ask him first.

Owner must do: open the Vercel preview on iPhone and check onboarding now shows "Step 1 of 3", "Step 2 of 3", "Step 3 of 3", with no business step. Send the Vercel log if the build fails.

Next: chunk 15, save to Supabase (needs Clerk connected to Supabase first).
