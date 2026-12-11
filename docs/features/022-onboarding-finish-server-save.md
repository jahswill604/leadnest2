# 022 Onboarding Finish saves on the server

Date: 2026-12-11.

Problem: tapping Finish on step 3 only showed "We are still loading your account. Wait a moment and tap Finish again." The old code blocked the save until Clerk's browser side `useUser()` reported a loaded user. On the owner's phone that never happened, so nothing was saved and the dashboard never opened.

What was made:
- `app/onboarding/actions.ts` (new): server action `saveOnboarding`. It takes the user id from the signed-in session on the server (`auth()`), reads the email with `currentUser()`, keeps only known niches, areas and options, then does the same three writes as before: `profiles` upsert, the email row in `alert_preferences`, then `onboarding_completed = true`. It uses `createServerSupabase()` so row level security still applies.
- `components/OnboardingWizard.tsx`: Finish now calls the action and opens `/dashboard` on success. No more wait for `useUser` or `useSupabase`. Errors show under the buttons.

What the user sees: Finish shows Saving, then the dashboard. If the session ended: "Your session has ended. Please sign in again." If Supabase fails: "We could not save your answers..."; the real error goes to the Vercel log (`saveOnboarding failed`).

Decisions and why: saving on the server removes the dependency on browser Clerk state (a common failure on phones with cookie limits) and checks the input on the server.

Not verified: the AI sandbox cannot run `next build` or a browser, so this was not tested. Vercel builds it.

Owner must do: after the deploy, sign in, go through onboarding on the phone and tap Finish. If it fails, send a screenshot or the Vercel log line `saveOnboarding failed`. If the message says the session has ended, the Clerk session cookie is not reaching the server; check the Clerk domain settings.

Next: chunk 24 (read the sitemap).
