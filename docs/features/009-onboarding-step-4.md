# 009 Onboarding step 4: temperature, window, alert channels (chunk 14)
Date 2026-12-11. Commit: the one titled "Onboarding step 4" in git log.

What was made: step 4, the last wizard screen. Three questions: lead temperature (Hot only, default; Hot and warm; All leads), freshness window (Last 7 days or Last 14 days, default 14), and alert channels (Email as a tickable card, default on; WhatsApp and Telegram shown greyed with a "Coming soon" badge). If Email is unticked a line says leads still show in the dashboard. A note says saving is built next, and there is no Finish button yet.

Files added or changed:
- `components/OnboardingWizard.tsx`: new state `temperature`, `windowDays`, `emailOn`; step 4 replaces the placeholder; draft restore validates all three.
- `components/onboarding-fields.css`: added `.checkbox`, `.choice-soon`, `.choice-title`, `.wizard-note`.
- `docs/features/009-onboarding-step-4.md`, `HANDOFF.md`, `docs/BUILD_PLAN.md`

What the user sees: "Step 4 of 4", radio cards for temperature and window, checkbox card for Email, two disabled cards, Back button only.

Decisions and why:
- Values match the database exactly: `temperature` is hot, hot_warm or all; `window_days` is 7 or 14 (the DB allows 1 to 14; the app only offers 7 and 14).
- Window defaults to 14 (longest, shows the most). Temperature defaults to hot, as the spec says.
- Email destination is not asked: it will be the account email from Clerk, filled at save time in chunk 15.
- `alert_preferences.min_score` keeps its default of 80 for now. Chunk 31 (matching) should read `profiles.temperature` to decide what alerts, as the spec says; do not duplicate that logic into `min_score` unless needed.
- Disabled channels are `div`s with `aria-disabled`, not buttons, so they cannot be activated.
- No Finish button until saving works, so the owner is not given a button that does nothing. Chunk 15 adds it.
- Not built or run by the AI (no network). Vercel builds it.

Owner must do: open the Vercel preview on iPhone and go through all four steps; check Back keeps your answers and a refresh keeps them. Send the Vercel log if the build fails. Open tasks in HANDOFF section 6 are unchanged, but task 2 (connect Clerk to Supabase) must be done before chunk 15 can be tested.

Next: chunk 15, save to Supabase: upsert `profiles`, write the email row in `alert_preferences` (only if Email is on), set `onboarding_completed = true`, add the Finish button, redirect to `/dashboard`, and send users with `onboarding_completed = false` from `/dashboard` to `/onboarding`.
