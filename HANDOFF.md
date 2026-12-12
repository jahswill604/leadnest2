# LeadNest handoff (index and current state)

Updated 2026-12-12 after feature 056. This file is the short index. The complete single-file handoff (all sections, tables, history) is `LeadNest_Handoff30.md`, which the owner downloads from the chat and gives to any AI agent. Facts below are checked against the repo and the database on 2026-12-12. Details per feature are in `docs/features/NNN-*.md`.

## What the project is
LeadNest finds fresh requests from real people in Port Harcourt, Nigeria and alerts signed-in users when a request matches their category. Sources: marketsquare.africa and public X posts (Facebook, Instagram, TikTok later), read with Firecrawl. Stack: Next.js 15, Clerk, Supabase, Vercel, plain CSS. Repo `jahswill604/leadnest2` branch `main`; site https://leadnest2.vercel.app. Owner: Clyde, iPhone only, dictates messages (wording can be rough).

## How to work (owner rules)
1. One small chunk at a time. Push every finished chunk to `main` immediately.
2. After every feature: a note `docs/features/NNN-name.md`, update this file, and give the owner the full handoff as a downloadable `.md` in the chat (he cannot open GitHub files in the chat). The handoff is written AFTER the build and says what was BUILT, never what is planned.
3. Save tokens without lowering quality: read only what the chunk needs, small edits, no repeated polish passes, short chat replies (answer first, end with the next step).
4. Best practice first, and say why in one line. Plain words. Never fake a result or claim a build passed when it was not run.
5. Plain code, no AI call per lead. Public content only. Never log in, never read private pages.
6. Never ask the owner to paste secret keys in chat. Say exactly what only he can do, with tap steps.

## Current state (features 001 to 056)
- Engine: Market Square slice reader, X search batch (query generator, key pool, credit budget, research that runs on the server). Admin at `/admin` (owner only): Engine, API keys, Leads, Users, Activity, Settings.
- Features 051 to 056 (details in `docs/features/`): 051 Market Square 404 fix; 052 live activity log; 053 X queries and stall fix; 054 admin Leads by city; 055 add credits for today; 056 X queries rebuilt (short ask phrase + city), X window 28 days on 2026-12-12 then one day, old queries deleted. Not run live: `tsc`, `next build`, any live research since 051.
- Clear-intent gate `lib/engine/intent.ts` (047, strengthened in 049) runs inside `parseXPost`. Fresh-posts-only rule from 2026-12-13 (048, last 24 hours).
- Dashboard `/dashboard` shows leads for the user's chosen categories, with counts per category.
- Feature 049: deleted leads stay deleted (table `deleted_leads` plus trigger `leads_skip_deleted`; code `app/admin/remove-leads.ts`). 6 leads are in category Other, which no sign-up category matches.
- Feature 050: the Quality check on `/admin/leads` lists each flagged lead with full post, Open on X, Approve (`leads.owner_approved`) and Delete.
- Not tested live: features 040 to 056. `tsc` and `next build` not run in the AI sandbox; Vercel builds on push.

## Open owner decisions
- Category Other (6 leads: massage x2, dog, photocards, parasol, gold): add sign-up categories such as Beauty and wellness, Pets, Gifts, or leave them hidden.
- Score line for cold leads (built 50, old rule said 30) and delete edge (28 days versus day 29).
- Alert channel for the owner; social connector choice (Ayrshare or Nango) before Phase 8.

## Next steps
0. Owner presses Run research now on `/admin` and sends the X lines of the live log (feature 056). If tier 1 finds little, try a Firecrawl deep research pass or more ask phrases.
1. Owner reviews the flagged leads on `/admin/leads` (approve or delete), then runs research and confirms deleted ones stay gone; sends a screenshot.
2. Save the `reset_reading` SQL into `supabase/migrations/` (it exists only in Supabase). Note 042 is missing; write it.
3. Then: Facebook excerpt parser, website batches, relabel stored rows by age, lead detail and Save, alerts.

## Money and keys
Firecrawl free plan with a key pool (`FIRECRAWL_API_KEYS`). Daily allowance is computed from real key balances. Secrets live only in Vercel variables. The Clerk dev secret key in `.env.production` must be rolled before launch.

## Accounts
GitHub `jahswill604/leadnest2` (public). Clerk app `LeadNest` (development). Supabase project `leadnest`, ref `ppnarptiwftdgkwstklt`. Other Clerk apps and Supabase projects of the owner: never touch.
