# LeadNest handoff (index and current state)

Updated 2026-12-13 after feature 079a. The newest handoff is `docs/handoffs/LeadNest_Handoff50.md` (its second half is in `LeadNest_Handoff49.md`). Read it first. Details per feature are in `docs/features/`.

## Latest
- 079a: review screen `/admin/searches` (Manual/Automatic switch, approve or reject proposed searches, blacklist list with Unblacklist). On branch `076-window-7days`, not type checked or live. Note `079a-review-screen.md`.
- 076 part 2: daily add of 5 new searches (one ask phrase plus one place, 5 different states a day, no repeats, blacklisted ones never come back). New rows wait as `proposed` while `engine_control.new_searches_auto` is false. Built on branch `076-window-7days`, not yet type checked or live. Switch `DAILY_ENABLED` in `lib/engine/switches.ts`. Note `076b-daily-add.md`.
- 076 part 1: only the 21 winning searches remain (18 X, 3 Instagram), plus 2 engine cursor rows and 124 website rows. Backup in table `sources_backup_20261213`. Automatic search generators are off (`AUTO_TOPUP=false`). Note `076-winners-only.md`.
- 075: the 508 fix. The app no longer calls itself; a Supabase minute timer (`engine_tick`, pg_cron) runs one step a minute while a research is open. Note `075-engine-minute-timer.md`.
- 074: only short searches. Long or unfinished ones were deleted on all platforms and are blocked by the trigger `block_long_query`. Note `074-short-searches-only.md`.
- 072 to 073h: doubtful posts go to Unclear; filters and bulk actions on `/admin/unclear`. Deployed; live page not checked.

## Next steps
1. Coding agent: run `npm test` and `tsc`, publish branch `076-window-7days`, then check 5 `origin='daily'` rows appear after a heartbeat.
2. Check `/admin/searches` live (approve, reject, switch, unblacklist).
3. Run on all 5 platforms with the 1 week window; a real lead on any platform makes a winner, none on all 5 blacklists it (flag, not delete); winners run once a day (077, 078).
4. Website and forum searches (080). Delete the old engines after the owner checks nothing needs them.
5. Lead detail and Save, Saved page, in-app then email alerts, more sources.

## What the project is
LeadNest finds fresh requests from real people in Port Harcourt, Nigeria and alerts signed-in users by category. The owner wants it to work for any state. Stack: Next.js 15, Clerk, Supabase, Vercel, Firecrawl, Groq, plain CSS. Repo `jahswill604/leadnest2` branch `main`; site https://leadnest2-lk9j.vercel.app. Owner: Clyde, iPhone only, dictates messages.

## Owner rules
1. One small chunk at a time. Say what you will build, wait for "go", push to GitHub when done.
2. After every feature: a note in `docs/features/`, update this file, and give a downloadable handoff in chat (the owner cannot open GitHub files in chat). Say what was built, not what is planned.
3. Only short searches. Delete long ones; do not park them.
4. Plain words. Never claim a build or test that was not run.
5. Plain code first; AI (Groq) for intent checks and writing ask phrases. Public content only. Never log in or read private pages.
6. Never ask for secret keys in chat.
7. The repo is public: no lead names, handles or phone numbers.
8. Spend as little token credit as you can (read only the files you need).

## Open owner decisions
- Websites credit share: 25% or 50%. Trial searches filling every slot.
- Category Other; alert channel; social connector (Ayrshare or Nango).
- 24 hour freshness rule versus 28 day lead life.
- Check the list of states and spellings in `PLACES` (`lib/engine/daily-add-calc.ts`).

## Money and keys
Firecrawl free plan with a key pool (`FIRECRAWL_API_KEYS`). Secrets live in Vercel variables. The Clerk dev secret key in the repo must be replaced before launch.

## Accounts
Supabase project `leadnest`, ref `ppnarptiwftdgkwstklt`. Never touch the owner's other projects.
