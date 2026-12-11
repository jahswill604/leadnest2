# 015 Save onboarding to Supabase (chunk 15)
Date 2026-12-11. Commit: see `git log` (message starts with 'Chunk 15').

What was made: the Finish button on onboarding step 3 saves the answers to Supabase, and `/dashboard` now sends users who have not finished onboarding to `/onboarding`.

Setup done by the AI with the connectors (not code): in Clerk (app LeadNest, development instance) the session token now carries `role = authenticated` (`session.claims`). The owner then registered `https://trusting-catfish-3513.clerk.accounts.dev` under Supabase, Authentication, Third-Party Auth, Clerk. Owner task 2 is DONE.

Files changed: `components/OnboardingWizard.tsx` (uses `useUser`, `useSupabase`, `useRouter`; new `finish`), `app/dashboard/page.tsx` (async server component with the redirect gate; empty-state text updated).

Save order in `finish`: (1) upsert `profiles` on `user_id` with email, niches, city, neighborhoods, lead_type, temperature, `window_days = 28`; (2) if Email is ticked and the account has an email, upsert `alert_preferences` on `(user_id, channel)` as channel `email`, enabled true; if Email is off, set any existing email row to `enabled = false`; (3) set `onboarding_completed = true`; then clear the session draft and go to `/dashboard`. Profile goes first because `alert_preferences.user_id` points to `profiles`. Completed is set last so a failed save never marks a half-saved profile as done. Failures show an error and the button works again.

Never written: `budget_min`, `budget_max`, `sells`, `business_name`. The in-app alert has no row (always on). `alert_preferences.min_score` stays at its default 80; matching (chunk 31) should read `profiles.temperature`.

Decisions: the dashboard gate fails open. If reading the profile errors (for example a token problem), the page still shows instead of looping to onboarding. Revisit when the real feed exists.

Not run through `next build` (no sandbox network); Vercel builds it. Not tested end to end yet.

Owner must do: open the live site on the phone, sign in, finish onboarding, and confirm the dashboard opens. Send the Vercel log or the error text if anything fails.

Next: owner phone test, then chunk 18 (dashboard layout and navigation).
