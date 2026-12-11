# 013 Chunk 14b: 28 days in public copy and database migration
2026-12-11, commit: see git log (message starts "Chunk 14b")

What was made: every place that said 14 days now says 28, and the Cold label now says never shown. A SQL migration was written for the database.

Files changed: `lib/site.ts` (STEPS, TEMPS, FAQS), `app/page.tsx` (key facts strip), `components/Engine.tsx` (verify step, Cold segment), `components/LeadRules.tsx` (28 days; added "Weak leads that score below 50" to what we leave out), `app/privacy/page.tsx`. Checked and left alone because they had no 14-day text: How it works, About, Terms. New file: `supabase/migrations/20261211000000_window_28_days.sql`.

The migration: (1) `profiles.window_days` check becomes 1 to 28 and the default becomes 28; (2) the `leads_read_fresh` policy becomes last 28 days AND `temperature in ('hot','warm')`, so cold leads can never be read even if one is stored.

STATUS OF THE DATABASE: NOT APPLIED. This session's AI has no Supabase tool. The owner must run the SQL once in the Supabase SQL editor. Until then the database still says 14 days. Chunk 15 must not run before this is applied, or saving `window_days = 28` will be rejected.

Decisions and why: cold leads are blocked in the policy as well as in the engine, because the rule is never show them. The default for `window_days` is 28 so a profile row without the value is still correct.

Owner must do: run the SQL (tap steps are in the chat message and in HANDOFF section 6).

Not run through `next build` (no sandbox network); Vercel builds it.

Next: chunk 15, save onboarding to Supabase (needs Clerk connected to Supabase and the SQL applied).
