# LeadNest handoff (index and current state)

Updated 2026-12-13 after feature 079a. The newest complete handoff is `docs/handoffs/LeadNest_Handoff47.md` (46 holds the agreed search plan); Handoff 51 (13 December) adds features 077 and 078 and the decisions on other states. Read them first. Details per feature are in `docs/features/`.

## Latest
- 079a: one city rule for X, Instagram, TikTok, Reddit, Facebook and websites. A post that names any known Nigerian city is accepted; a clear one for another city is stored under that city and hidden from users; a post that names two or more cities is settled by the same AI call that checks the intent (if the AI cannot choose, it goes to Unclear, never dropped); a post that names no city is still rejected. Replaces the 078 special case in `social-run.ts`. New: `namedCities` in `cities.ts`, option `anyCity` in `parseXPost`, option `chooseCity` in `screenLead`, tests `cities.test.ts` and `check-intent.test.ts`. Not type-checked or tested yet: run `npm test` and a build. Note `079a-one-city-rule-all-sources.md`.
- 080: the daily credit cap is back on (`NO_DAILY_CAP = false` in `lib/engine/budget.ts`). Add credits raises today's allowance at once, so "Left" on the admin screen is a real number. Extra credits are for TODAY ONLY: the carry-over to tomorrow was removed, and the carry switch is gone from the screen. Not type-checked or tested yet. Note `080-daily-cap-on-bonus-today-only.md`.
- 078: X posts that name one other Nigerian city were kept under that city (now replaced by 079a). `detectCity` stays in `cities.ts` for its tests. Note `078-other-states-kept-hidden.md`.
- 077: wording fix only, no change to what is saved. The Market Square check log line now says how many were really added, skipped on purpose, and not kept. Changed `reconcileMarketSquare` in `lib/engine/held.ts`. Note `077-market-square-check-wording.md`.
- 076 part 1: only the 21 winning searches remain (18 X, 3 Instagram), plus 2 engine cursor rows and 124 website rows. Backup in table `sources_backup_20261213`. Automatic search generators are off (`AUTO_TOPUP=false`). Next: the daily 5 new searches across all states (needs owner "go"). Note `076-winners-only.md`.
- 075: the 508 fix. The app no longer calls itself; a Supabase minute timer (`engine_tick`, pg_cron) runs one step a minute while a research is open. **Owner must save `engine_trigger_secret` in Supabase Vault** or the timer does nothing. Note `075-engine-minute-timer.md`.
- 074: only short searches. Long or unfinished ones were deleted on all platforms and are blocked by the trigger `block_long_query`. Note `074-short-searches-only.md`.
- 072 to 073h: doubtful posts go to Unclear; filters and bulk actions on `/admin/unclear`. Deployed; live page not checked.

## Findings to remember (checked 2026-12-13)
- A Market Square page can look "missing" because leads that came from X are stored under their x.com link, not the Market Square link. That is not a lost lead.
- The database triggers `skip_duplicate_lead` (same text under another link) and `skip_deleted_lead` (owner deleted it) silently skip inserts on purpose. The `unclear_leads` table is empty; the Unclear list lives in `leads` with `intent_status = 'unclear'`.
- Pages older than 28 days are never kept.
- "0 searches ready" in a round was NOT the credit cap (it was off until 080). X winners rest 6 hours after a search (`WINNER_REST_HOURS` in `x-pick.ts`), and there are no trial X searches while `AUTO_TOPUP=false`. Instagram winners and "other platforms" running 0 searches is not explained yet (check `other-run.ts` and `other-search.ts`).
- Every source except Market Square passes through `parseXPost` (city, advert, job, freshness, intent rules) and then `screenLead` (AI intent). That is why the city rule could be changed in one place (079a).
- The dashboard shows a user only leads whose `city` equals their profile city (Port Harcourt by default). Other cities are stored but hidden. Not checked: whether onboarding or settings lets a user choose another city.
- Owner goal (2026-12-13): search other states and other niches, keep what is found in the database, show users only Port Harcourt and their own niches for now. A niche that is not on the site but has many relevant posts can be added later by the owner. Owner will raise the daily credits when the other-niche search is built.

## Next steps
1. Run `npm test`, a type check and a build for 077, 078, 079a and 080. Owner saves the Vault secret; check one research runs a step a minute.
2. 079b: read `ms-list.ts` and `held.ts` and apply the same city and intent rule to Market Square; make the log wording say it. Needs the owner's "go".
3. Check onboarding and settings so no user can pick a city other than Port Harcourt while other states are hidden.
4. Chunk 3 (081): searches for other niches and other states; results kept so the owner can see which niche has many posts. Needs the owner's "go" and a higher daily credit allowance. Builds on 076 part 2 (daily 5 new searches in the winners' shape, blacklist the empty ones).
5. Lead detail and Save, Saved page, in-app then email alerts, more sources.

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
