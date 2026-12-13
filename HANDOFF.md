# LeadNest handoff (index and current state)

Updated 2026-12-13 after feature 073h (the repo is also ahead with 061 to 070c, see `docs/features/` and `docs/handoffs/`). This file is the short index. The newest complete single-file handoff is `LeadNest_Handoff44.md` (also in `docs/handoffs/`), which the owner downloads from the chat. Details per feature are in `docs/features/NNN-*.md`.

## Latest (072 to 073h, 2026-12-13)
- 072: doubtful Market Square and X posts go to Unclear (not deleted). Notes `072-keep-doubtful-in-unclear.md`.
- 073a to 073d: `/admin/unclear` has filters (source, reason, city, category, age, has contact, text search), best-first ranking, 50 per page, bulk List and Delete, and rejected X posts keep their text. Notes `073-unclear-filters-bulk-text.md`.
- 073e: bulk actions (tick boxes, List ticked, Delete ticked, Delete all job posts) are hidden until the owner taps Show bulk actions. Notes `073e-hide-bulk-actions.md`.
- 073f: grouping fixes in `unclear-calc.ts` (Job seeker and job request reasons count as Job post; X (public post) counts as X; Instagram and TikTok are their own sources). Also wrote `filter-auto.tsx` (auto-apply on change), which is NOT used since 073h. Notes `073f-unclear-filters-auto-apply.md`.
- 073g: wrote `narrowFacets` (menu numbers that narrow by the other filters), NOT used since 073h. Notes `073g-narrowing-menu-counts.md`.
- 073h: the filter bar is back to the Apply button and full counts, after the owner saw `0 of 674 shown`. The cause of the 0 is not confirmed. Notes `073h-restore-filter-bar.md`.
- Only the pure logic test (6 of 6) was run. Vercel build and live page for 073a to 073h are NOT checked yet.

## Earlier (071, 2026-12-13)
- Zero-results check: Market Square 0 new is correct; X winners work; one post lost to the old city check (`Port-harcourt`), already fixed, test added in `lib/engine/social.test.ts`. Only about 212 trial searches ever ran (not 39,648). Open owner decisions: websites credit share (25% in 068a, 50% in 070c) and whether trials fill every slot when no winner is due. Read `docs/features/071-zero-results-check.md`.

## What the project is
LeadNest finds fresh requests from real people in Port Harcourt, Nigeria and alerts signed-in users when a request matches their category. Sources: marketsquare.africa and public X posts (Facebook, Instagram, TikTok later), read with Firecrawl. Stack: Next.js 15, Clerk, Supabase, Vercel, plain CSS. Repo `jahswill604/leadnest2` branch `main`; site https://leadnest2.vercel.app. Owner: Clyde, iPhone only, dictates messages (wording can be rough).

## How to work (owner rules)
1. One small chunk at a time. Push every finished chunk to `main` immediately.
2. After every feature: a note `docs/features/NNN-name.md`, update this file, and give the owner the full handoff as a downloadable `.md` in the chat. Written AFTER the build; says what was BUILT, never what is planned.
3. Save tokens without lowering quality.
4. Best practice first, and say why in one line. Plain words. Never fake a result or claim a build passed when it was not run.
5. Plain code first. AI (Groq) is used for the intent check, the rescan of listed leads and writing X queries (owner request, 057 to 060). Public content only. Never log in, never read private pages.
6. Never ask the owner to paste secret keys in chat. Say exactly what only he can do, with tap steps.
7. The repo is public: never put lead names, handles or phone numbers in it.

## Current state (features 001 to 060)
- Engine: Market Square slice reader, X search batch, research that runs on the server. Admin at `/admin` (owner only): Engine, Unclear intent, API keys, Leads, Users, Activity, Settings.
- 060: X weekly query cycle. `/admin/settings` > X queries: Create start-up batch (30 per niche), weekly switch (OFF by default). Queries have a state (trial, winner, retired, dormant) in `sources`; about 80% of X searches go to winners, 20% to trials (3 tries each). Needs migration `20261212190000_x_weekly_cycle.sql` and `GROQ_API_KEY`. Notes `060-x-weekly-cycle.md`.
- 059: `/admin/unclear` button scans already listed leads with Groq (intent, category, city) and moves doubtful ones to Unclear.
- 058: the AI check uses Groq (`GROQ_API_KEY`, openai/gpt-oss-120b), not Vercel AI Gateway. The 057 line below about the Gateway is out of date.
- 057: `leads.intent_status` / `intent_reason`; RLS hides `unclear` from users; `/admin/unclear` has List it and Delete. New leads: `lib/engine/check-intent.ts` (rules, then AI through Vercel AI Gateway). The AI is OFF until the owner adds a card in Vercel AI Gateway (403). 29 stored posts were moved to unclear. Vercel build of `764a6de` READY. Not run live.
- 051 to 056: see `docs/features/`.
- Older gate `lib/engine/intent.ts` still rejects obvious adverts and memes from X. From 2026-12-13 only posts from the last 24 hours become leads (048).
- Deleted leads stay deleted (049). 28-day rule unchanged.

## Open owner decisions
- Category Other: add sign-up categories or leave hidden.
- Score line for cold leads and delete edge (28 days versus day 29).
- Alert channel; social connector choice (Ayrshare or Nango).
- Websites credit share: 25% (068a) or 50% (070c). Trial searches: may they fill every slot when no winner is due (rule 062)?
- 24 hour rule (`freshness.ts`, 048) versus the 28 day life: old doubtful posts now go to Unclear. Owner may want a wider window for clear leads.
- Review the Unclear AI unsure group and the job posts (about 237).
- Unclear filter bar: bring back auto-apply and narrowing numbers (unused code exists), or delete them.

## Next steps
0. Owner applies migrations `20261212180000` and `20261212190000`, checks `GROQ_API_KEY`, runs the start-up batch in `/admin/settings`, scans listed leads in `/admin/unclear`, then runs research and reports the yield.
0a. Check the Vercel build of commits `e612cea`, `a60c6d7`, `5f2cdb9` and `9cf510d`, then `/admin/unclear` on the iPhone (all 674 show with no filter, Apply works, Clear resets, Show bulk actions works).
0b. Then build more sources: Reddit and Nairaland first, then other sites, then Facebook, Instagram and TikTok (owner plan, 2026-12-12).
0c. Rest of the 28 day X check (weekly windows 15 Nov to 13 Dec, phrases "looking for", "I need", "where can I").
1. Leave unclear posts out of the `/admin/leads` list and counts.
2. Save the `reset_reading` SQL into `supabase/migrations/`. Note 042 is missing.
3. Then: Facebook excerpt parser, website batches, lead detail and Save, alerts.
4. Write feature notes for 068 to 070c (none exist) after reading commits `2c231d1` to `d0d1679`.

## Money and keys
Firecrawl free plan with a key pool (`FIRECRAWL_API_KEYS`). Secrets live only in Vercel variables. The Clerk dev secret key in `.env.production` must be rolled before launch. Save Firecrawl credits: read the database before calling Firecrawl.

## Accounts
GitHub `jahswill604/leadnest2` (public). Clerk app `LeadNest` (development). Supabase project `leadnest`, ref `ppnarptiwftdgkwstklt`. Other projects of the owner: never touch.
