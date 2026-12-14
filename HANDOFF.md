# LeadNest HANDOFF (Handoff 85, 14 December 2026, feature 086)

Older handoffs (81 and before) are downloaded by the owner from the chat; feature notes are in `docs/features/`. All pushes go to `jahswill604/leadnest2`, branch `main`.

## Owner and rules
- Owner: Clyde, iPhone only, dictates messages. Plain words, short answers.
- One small chunk at a time; feature note, this file and a downloadable handoff after every build, without being asked. Never claim a test or build that was not run. No lead names, handles or phone numbers in the repo. Never ask for secret keys in chat.
- Stack: Next.js 15, Clerk, Supabase (ref `ppnarptiwftdgkwstklt` only), Vercel (project leadnest2), Firecrawl key pool, Groq. Site https://leadnest2-lk9j.vercel.app.

## Freshness (owner, 2026-12-14)
Every engine keeps posts for 72 hours (commit 46c8e46), with the same screening. A post already stored is never saved again.

## Built: 084c, 085, 085b, 085c and 086 (live stream: cards per search with a dropdown; the button always searches the oldest phrases when none is due; skipped results are logged)

## Built earlier: 084c, 085, 085b and 085c (junk by address: engine skips topic pages and hidden Google redirects; Unclear page has Move junk to rejected with Undo)

## 085
- 085: `/admin` has ONE main button "Find leads now" (`control-panel.tsx`, `control-actions.ts`): un-pauses, opens a research (Market Square + X) and runs a web search step. "Stop" stops all. "Automatic" is `engine_control.auto_mode`.
- Web search also steps on the minute timer while a research is open, and on the 30 minute heartbeat when Automatic is ON. There is no separate search switch any more. Lock in `catchall-switch.ts`.
- Credits panel and Reset are on Settings. Keys and jobs are on their own pages.
- 084c: own meter `credit_days.source='search'` (migration applied), daily cap 170; post date read from the address (`url-date.ts`), undated posts go to Unclear; rest 4 hours only after a whole round with nothing new (`search-step.ts`).

## 086 notes
- Live activity: `lib/engine/log-groups.ts` (pure, tested) groups engine_log lines into cards; `app/admin/live-log.tsx` draws them.
- Only 8 search phrases exist (5 trial, 3 winner). A round with nothing new rests 4 hours; a manual press still searches the oldest phrases.
- Market Square and X show 1451 of 650 credits today, so their rounds are skipped. Not investigated: why the spend passed the allowance.
- An old alert "An X slice failed: X query states could not be read (column sources.last_found...)" is on /admin. The column exists in the database; probably stale. Dismiss it, and watch whether it comes back.

## State at build time
- The owner had the engine STOPPED. Automatic was ON, so after Find leads now it keeps searching until Stop.
- The web search has never run live. The GitHub heartbeat is not confirmed to be calling the site.

## Known gaps
1. Time filter: a live `qdr:d3` search was accepted but returned a post marked "2y". Do not trust it; the date checks do the work.
2. Reposts with identical text are skipped by the database trigger `leads_skip_duplicate`; edited reposts are not. A skipped one is still counted as saved.
3. Public text in `lib/site.ts` and `app/page.tsx` still says 28 days, 7/14 day hot and warm, and a phone number in the post. Ask the owner before changing.
4. A snippet that names no city is rejected. Measure on 2 or 3 runs.
5. Check the Firecrawl keys can carry about 170 search credits a day on top of the rest.
6. Replace the Clerk secret key that is in the public repo before launch.

## Next (each gets its own handoff)
1. Owner presses Find leads now; read the live log and tune.
2. 084d agent runner that saves (cap 100, 200 or 300, default 100; state in `engine_kv` `agent_run`). Open: agent clicks out of the daily cap or paid separately (suggested: separately).
3. 084e live stream. 4. 084f engine comparison (`perCredit`). 5. 084g remove Test niches (move `saveNicheAction` first).
