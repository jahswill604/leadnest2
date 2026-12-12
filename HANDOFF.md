# LeadNest handoff (index and current state)

Updated 2026-12-12 after feature 057. This file is the short index. The complete single-file handoff is `LeadNest_Handoff31.md`, which the owner downloads from the chat. Details per feature are in `docs/features/NNN-*.md`.

## What the project is
LeadNest finds fresh requests from real people in Port Harcourt, Nigeria and alerts signed-in users when a request matches their category. Sources: marketsquare.africa and public X posts (Facebook, Instagram, TikTok later), read with Firecrawl. Stack: Next.js 15, Clerk, Supabase, Vercel, plain CSS. Repo `jahswill604/leadnest2` branch `main`; site https://leadnest2.vercel.app. Owner: Clyde, iPhone only, dictates messages (wording can be rough).

## How to work (owner rules)
1. One small chunk at a time. Push every finished chunk to `main` immediately.
2. After every feature: a note `docs/features/NNN-name.md`, update this file, and give the owner the full handoff as a downloadable `.md` in the chat. Written AFTER the build; says what was BUILT, never what is planned.
3. Save tokens without lowering quality.
4. Best practice first, and say why in one line. Plain words. Never fake a result or claim a build passed when it was not run.
5. Plain code first. AI is used for the intent check (owner request, 057). Public content only. Never log in, never read private pages.
6. Never ask the owner to paste secret keys in chat. Say exactly what only he can do, with tap steps.

## Current state (features 001 to 057)
- Engine: Market Square slice reader, X search batch, research that runs on the server. Admin at `/admin` (owner only): Engine, Unclear intent, API keys, Leads, Users, Activity, Settings.
- 057: `leads.intent_status` / `intent_reason`; RLS hides `unclear` from users; `/admin/unclear` has List it and Delete. New leads: `lib/engine/check-intent.ts` (rules, then AI through Vercel AI Gateway). The AI is OFF until the owner adds a card in Vercel AI Gateway (403). 29 stored posts were moved to unclear. Vercel build of `764a6de` READY. Not run live.
- 051 to 056: see `docs/features/`.
- Older gate `lib/engine/intent.ts` still rejects obvious adverts and memes from X. From 2026-12-13 only posts from the last 24 hours become leads (048).
- Deleted leads stay deleted (049). 28-day rule unchanged.

## Open owner decisions
- Category Other: add sign-up categories or leave hidden.
- Score line for cold leads and delete edge (28 days versus day 29).
- Alert channel; social connector choice (Ayrshare or Nango).

## Next steps
0. Owner reviews `/admin/unclear`, then presses Run research now and sends the live log lines.
1. Leave unclear posts out of the `/admin/leads` list and counts.
2. Save the `reset_reading` SQL into `supabase/migrations/`. Note 042 is missing.
3. Then: Facebook excerpt parser, website batches, lead detail and Save, alerts.

## Money and keys
Firecrawl free plan with a key pool (`FIRECRAWL_API_KEYS`). Secrets live only in Vercel variables. The Clerk dev secret key in `.env.production` must be rolled before launch.

## Accounts
GitHub `jahswill604/leadnest2` (public). Clerk app `LeadNest` (development). Supabase project `leadnest`, ref `ppnarptiwftdgkwstklt`. Other projects of the owner: never touch.
