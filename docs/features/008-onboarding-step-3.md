# 008 Onboarding step 3: budget, what you sell, business name (chunk 13)
Date 2026-12-11. Commit: the one titled "Onboarding step 3" in git log.

What was made: step 3 of the onboarding wizard. Three optional fields: budget range in naira (lowest and highest), a short "what you sell or offer" text (max 200 characters, with counter), and business name (max 80). Nothing is required; Continue works with all fields empty.

Files added or changed:
- `components/onboarding-fields.css` (new): `.field`, `.field-label`, `.field-hint`, `.input`, `.money`, `.range-row`, `.field-count`. First form-field styles in the project. Imported by the wizard (App Router allows global CSS imported from a component).
- `components/OnboardingWizard.tsx`: new state `budgetMin`, `budgetMax`, `sells`, `businessName`; step 3 screen; draft in sessionStorage now stores them (restored values are re-cleaned).
- `docs/features/008-onboarding-step-3.md`, `HANDOFF.md`, `docs/BUILD_PLAN.md`

What the user sees: "Step 3 of 4". Two money fields side by side (stacked under 380px) with a naira sign and thousands commas while typing, a text area, a name field, then Back and Continue. If lowest is higher than highest, Continue shows an error and stays on the step.

Decisions and why:
- Budget is held as a digits-only string (max 12 digits, no leading zeros) and shown with commas. At save time (chunk 15) convert empty to null and others to numbers for `profiles.budget_min` and `budget_max`; trim `sells` and `business_name` and save empty as null.
- The budget label says it ranks leads that state a budget; it does not promise filtering. Real use is decided in matching (chunk 31).
- Inputs use 16px text so iPhone Safari does not zoom on focus.
- Own CSS file so the big `globals.css` was not resent. Fold it into `globals.css` later if wanted.
- Not built or run by the AI (no network). Vercel builds it.

Owner must do: open the Vercel preview on iPhone, go to step 3, type a budget (check commas), test lowest higher than highest, and test a refresh. Send the Vercel log if the build fails. Open tasks in HANDOFF section 6 are unchanged.

Next: chunk 14, step 4 (temperature, 7 or 14 day window, notification channels). Reuse `.choice` radio cards; email enabled, WhatsApp and Telegram shown as coming soon.
