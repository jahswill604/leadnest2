# LeadNest handoff (index and current state)

Updated 2026-12-13 after feature 078. The newest complete handoff is `docs/handoffs/LeadNest_Handoff47.md` (46 holds the agreed search plan). Read it first. Details per feature are in `docs/features/`.

## Latest
- 078: X posts that name one other Nigerian city (for example Lagos, Abuja) are no longer thrown away as "not Port Harcourt". They get the same checks and are stored in `leads` under their real city. The feed only shows a user their own city, so they stay hidden. New `lib/engine/cities.ts`, small changes in `social.ts` and `social-run.ts`, tests in `cities.test.ts`. Not type-checked or tested yet: run `npm test` and a build. Note `078-other-states-kept-hidden.md`.
- 077: wording fix only, no change to what is saved. The log line "Market Square check: N saved pages were not in your leads; M added to Unclear" was misleading. It now says how many were really added, how many were skipped on purpose (same post already kept under its x.com link, or deleted by the owner), and how many were not kept (older than 28 days, or no text or date). Changed `reconcileMarketSquare` in `lib/engine/held.ts` (it now returns the number really added) and added a warning comment there. Note `077-market-square-check-wording.md`.
- 076 part 1: only the 21 winning searches remain (18 X, 3 Instagram), plus 2 engine cursor rows and 124 website rows. Backup in table `sources_backup_20261213`. Automatic search generators are off (`AUTO_TOPUP=false`). Next: the daily 5 new searches across all states (needs owner "go"). Note `076-winners-only.md`.
- 075: the 508 fix. The app no longer calls itself; a Supabase minute timer (`engine_tick`, pg_cron) runs one step a minute while a research is open. **Owner must save `engine_trigger_secret` in Supabase Vault** or the timer does nothing. Note `075-engine-minute-timer.md`.
- 074: only short searches. Long or unfinished ones were deleted on all platforms and are blocked by the trigger `block_long_query`. Note `074-short-searches-only.md`.
- 072 to 073h: doubtful posts go to Unclear; filters and bulk actions on `/admin/unclear`. Deployed; live page not checked.

## Findings to remember (checked 2026-12-13)
- A Market Square page can look "missing" because leads that came from X are stored under their x.com link, not the Market Square link. That is not a lost lead.
- The database triggers `skip_duplicate_lead` (same text under another link) and `skip_deleted_lead` (owner deleted it) silently skip inserts on purpose. The `unclear_leads` table is empty; the Unclear list lives in `leads` with `intent_status = 'unclear'`.
- Pages older than 28 days are never kept. The daily credit cap, not lack of posts, is why research shows "0 searches ready" after the allowance is used up.
- The dashboard shows a user only leads whose `city` equals their profile city (Port Harcourt by default). Other cities are stored but hidden. Not checked: whether onboarding or settings lets a user choose another city.
- Owner goal (2026-12-13): search other states and other niches, keep what is found in the database, show users only Port Harcourt and their own niches for now. A niche that is not on the site but has many relevant posts can be added later by the owner. Owner will raise the daily credits when the other-niche search is built.

## Next steps
1. Owner saves the Vault secret; check one research runs a step a minute. Run `npm test` and a build for 077 and 078.
2. Check onboarding and settings so no user can pick a city other than Port Harcourt while other states are hidden.
3. Search for other niches (not yet on the site) and other states: new searches, results kept as Unclear or hidden by city, so the owner can see which niche has many relevant posts. Needs the owner's "go" and a higher daily credit allowance. This replaces the 32,000-search import in Handoff 46 and builds on 076 part 2 (daily 5 new searches in the winners' shape, blacklist the empty ones).
4. Lead detail and Save, Saved page, in-app then email alerts, more sources.

## What the project is
LeadNest finds fresh requests from real people in Port Harcourt, Nigeria and alerts signed-in users by category. Stack: Next.js 15, Clerk, Supabase, Vercel, Firecrawl, Groq, plain CSS. Repo `jahswill604/leadnest2` branch `main`; site https://leadnest2-lk9j.vercel.app. Owner: Clyde, iPhone only, dictates messages.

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
