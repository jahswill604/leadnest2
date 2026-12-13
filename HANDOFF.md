# LeadNest handoff (index and current state)

Updated 2026-12-13 after feature 082d. The newest complete handoff is `docs/handoffs/LeadNest_Handoff60.md` (short copy; the full text was given to the owner as a download, and Handoff 57 in the same folder is the last full one). Read it first. Details per feature are in `docs/features/`.

## Latest
- 082d: all-niches brief now makes the agent visit every platform group in Pass 1 (first run stayed on X, Facebook and Nairaland); live credit meter on the test page from the job status; `usage.recorded` events shown raw in the live feed. Tests 147 of 147 pass locally; live run not seen. Note `082d-platform-coverage-and-credit-meter.md`.
- 082c: test page button "All niches, Port Harcourt (up to 200 credits)": one agent job for all 9 niches (`buildAllNichesBrief`, `ALL_CAP = 200`), results tagged with their niche, and a tally after the run (credits, kept requests, credits per kept request, found and kept per niche, niches with no result) plus a capped-run check line. Test page only, nothing saved. 147 of 147 tests pass locally (Node 22); type check shows only the old `business.test.ts` error; build and live run not seen. Plan agreed with the owner: daily pool of 800 credits, 200 per job with rollover, one job = one city with all niches, stop after several empty jobs; scheduler not built yet. Note `082c-all-niches-job.md`.
- 082: "Deep search (agent)" on the owner-only test page `/admin/test-niches`. A Firecrawl agent job searches many sites in rounds (800 credits per round, 1,500 per press, 3 rounds, daily cap still on). Results are checked like Search everywhere (skip saved, 7-day rule, request and city checks, real date read from the page). Nothing is saved; main research unchanged. Files: `lib/engine/agent.ts`, `agent-limits.ts`, `page-read.ts`, `ask-phrase.ts`, `app/admin/test-niches/deep-actions.ts`, `deep.tsx`. Previous session reported its tests pass; I did not run them; build and live run not seen. Risks: a capped run may report `failed` and lose partial results; button name clashes with the 070b deep web search. Note `082-deep-search-agent.md`.
- 081e: on the test page "Search everywhere", results with no date are opened (1 credit each, up to 8 per source) and the real date is read from the page details or the first lines of text (`lib/engine/page-date.ts`, used through `page-read.ts`). Test page only; main research unchanged. 6 date tests pass when run alone; full suite, type check and build not run by me. Note `081e-read-dates-from-pages.md`.
- 081d: test page uses a 7-day rule, skips posts already saved, searches customer wording, shows only likely requests and Unclear posts, and has a Retry button per source. Read from code, not run by me.
- 081a to 081c: owner-only `/admin/test-niches` page and "Search everywhere" over 7 sources (view only, nothing saved).
- 079b: Market Square requests that name two or more cities follow the same AI city rule. 12 niche test searches added (`origin = 'niche-test'`), not yet run: X had 0 credits left. 130 of 130 tests pass. Note `079b-market-square-two-cities-and-niche-test.md`.
- 079a: one city rule for X, Instagram, TikTok, Reddit, Facebook and websites. A post that names any known Nigerian city is accepted; a clear one for another city is stored under that city and hidden from users; a post that names two or more cities is settled by the same AI call that checks the intent (if the AI cannot choose, it goes to Unclear, never dropped); a post that names no city is still rejected. Replaces the 078 special case in `social-run.ts`. New: `namedCities` in `cities.ts`, option `anyCity` in `parseXPost`, option `chooseCity` in `screenLead`, tests `cities.test.ts` and `check-intent.test.ts`. Tests pass and Vercel built it; live behaviour not checked. Note `079a-one-city-rule-all-sources.md`.
- 080: the daily credit cap is back on (`NO_DAILY_CAP = false` in `lib/engine/budget.ts`). Add credits raises today's allowance at once, so "Left" on the admin screen is a real number. Extra credits are for TODAY ONLY: the carry-over to tomorrow was removed, and the carry switch is gone from the screen. Tests pass and Vercel built it; screen not checked. Note `080-daily-cap-on-bonus-today-only.md`.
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
- "0 searches ready" on 13 December was not the cap (it was off until 080): X winners rest 6 hours after a search (`WINNER_REST_HOURS` in `x-pick.ts`). Since 080 the cap can stop X: half of each day is held for websites. "Other platforms ran 0 searches" is because no Reddit, TikTok or Facebook searches exist and `AUTO_TOPUP=false`.
- Every source except Market Square passes through `parseXPost` (city, advert, job, freshness, intent rules) and then `screenLead` (AI intent). That is why the city rule could be changed in one place (079a).
- The dashboard shows a user only leads whose `city` equals their profile city (Port Harcourt by default). Other cities are stored but hidden. Not checked: whether onboarding or settings lets a user choose another city.
- Owner goal (2026-12-13): search other states and other niches, keep what is found in the database, show users only Port Harcourt and their own niches for now. A niche that is not on the site but has many relevant posts can be added later by the owner. Owner will raise the daily credits when the other-niche search is built.
- Owner decision (2026-12-13): accept posts up to 7 days old, reject older, never save the same post twice; open undated web results to read the real date. Built on the test page only so far; the main research still uses 24 hours.
- Firecrawl agent (082): a run that reaches its credit cap is reported as `failed` by the status call, per Firecrawl's docs. Check on the first capped run that partial results are kept. Free plan: 2 agent requests per minute.

## Next steps
1. Owner presses "All niches, Port Harcourt" on the test page and sends screenshots (live feed, credit meter, capped-run check, tally). Then decide the cap and whether jobs need a bigger Port Harcourt cap.
1b. After that, the daily scheduler (server cron, state in the database): 800 credits a day, 200 per job with rollover and a ceiling per job, skip empty cities, stop the day after several empty jobs (needs owner "go").
2. Rename the new Deep search button (clash with the 070b deep web search) and check capped-run results.
3. Owner says whether to move the main research to the 7-day rule.
4. Owner decides the website share (25% recommended).
5. Keep the text of rejected Instagram posts so rejections can be checked (needs "go").
6. Check onboarding and settings so no user can pick a city other than Port Harcourt.
7. Lead detail and Save, Saved page, in-app then email alerts, more sources.

## What the project is
LeadNest finds fresh requests from real people in Port Harcourt, Nigeria and alerts signed-in users by category. Stack: Next.js 15, Clerk, Supabase, Vercel, Firecrawl, Groq, plain CSS. Repo `jahswill604/leadnest2` branch `main`; site https://leadnest2-lk9j.vercel.app. Owner: Clyde, iPhone only, dictates messages.

## Owner rules
1. One small chunk at a time. Say what you will build, wait for "go", push to `main`.
2. After every feature: a note in `docs/features/`, update this file, and give a downloadable handoff that follows the layout of `LeadNest_Handoff45.md` (next and done, findings, what was built, status table, order, open items). Say what was built, not what is planned. Do this without being asked.
3. Only short searches. Delete long ones; do not park them.
4. Plain words. Never claim a build or test that was not run.
5. Plain code first; AI (Groq) for intent checks and writing ask phrases. Public content only. Never log in or read private pages.
6. Never ask for secret keys in chat.
7. The repo is public: no lead names, handles or phone numbers.

## Open owner decisions
- Websites credit share: 25% or 50%. Trial searches filling every slot.
- Category Other; alert channel; social connector (Ayrshare or Nango).
- 24 hour freshness rule versus 7 days versus 28 day lead life (main research).

## Money and keys
Firecrawl free plan with a key pool (`FIRECRAWL_API_KEYS`). Secrets live in Vercel variables. The Clerk dev secret key in the repo must be replaced before launch.

## Accounts
Supabase project `leadnest`, ref `ppnarptiwftdgkwstklt`. Never touch the owner's other projects.
