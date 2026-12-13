# LeadNest handoff (index and current state)

Updated 2026-12-13 after feature 074. The newest complete handoff is `docs/handoffs/LeadNest_Handoff45.md`. Read it first. Details per feature are in `docs/features/`.

## Latest
- 074: only short searches. Long or unfinished ones were deleted on all platforms and are blocked by the trigger `block_long_query`. Note `074-short-searches-only.md`.
- 072 to 073h: doubtful posts go to Unclear; filters and bulk actions on `/admin/unclear`. Deployed; live page not checked.

## Next steps
1. 075: fix `research kick answered 508` (the engine calls itself; use a Supabase scheduled job).
2. Run research and check what the short searches find.
3. Lead detail and Save, Saved page, in-app then email alerts, more sources.

## What the project is
LeadNest finds fresh requests from real people in Port Harcourt, Nigeria and alerts signed-in users by category. Stack: Next.js 15, Clerk, Supabase, Vercel, Firecrawl, Groq, plain CSS. Repo `jahswill604/leadnest2` branch `main`; site https://leadnest2.vercel.app. Owner: Clyde, iPhone only, dictates messages.

## Owner rules
1. One small chunk at a time. Say what you will build, wait for "go", push to `main`.
2. After every feature: a note in `docs/features/`, update this file, and give a downloadable handoff that follows the layout of `LeadNest_Handoff45.md` (next and done, findings, what was built, status table, order, open items). Say what was built, not what is planned.
3. Only short searches. Delete long ones; do not park them.
4. Plain words. Never claim a build or test that was not run.
5. Plain code first; AI (Groq) for intent checks and writing ask phrases. Public content only. Never log in or read private pages.
6. Never ask for secret keys in chat.
7. The repo is public: no lead names, handles or phone numbers.

## Open owner decisions
- Websites credit share: 25% or 50%. Trial searches filling every slot.
- Category Other; alert channel; social connector (Ayrshare or Nango).
- 24 hour freshness rule versus 28 day lead life.

## Money and keys
Firecrawl free plan with a key pool (`FIRECRAWL_API_KEYS`). Secrets live in Vercel variables. The Clerk dev secret key in the repo must be replaced before launch.

## Accounts
Supabase project `leadnest`, ref `ppnarptiwftdgkwstklt`. Never touch the owner's other projects.
