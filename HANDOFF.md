# LeadNest HANDOFF (Handoff 87, 14 December 2026, feature 088)

Older handoffs (81 and before) are downloaded by the owner from the chat; feature notes are in `docs/features/`. All pushes go to `jahswill604/leadnest2`, branch `main`.

## Owner and rules
- Owner: Clyde, iPhone only, dictates messages. Plain words, short answers.
- One small chunk at a time; feature note, this file and a downloadable handoff after every build, without being asked. Never claim a test or build that was not run. No lead names, handles or phone numbers in the repo. Never ask for secret keys in chat.
- Stack: Next.js 15, Clerk, Supabase (ref `ppnarptiwftdgkwstklt` only), Vercel (project leadnest2), Firecrawl key pool, Groq (the owner writes "Grok"; it is Groq). Site https://leadnest2-lk9j.vercel.app.

## Owner's design: ONE search for every platform
The owner does not want a separate search per platform. The web search (`catchall-run.ts`) should cover X and all other social media. Groq's new phrases must therefore be platform-neutral. The Firecrawl agent runner (084d) is NOT built yet; do not assume it exists.

## Freshness (owner, 2026-12-14)
Every engine keeps posts for 72 hours (commit 46c8e46), with the same screening. A post already stored is never saved again.

## Built this time: 088 (two fixes after the first live search)
- Live result (owner's log + the `sources` table): a press searched only 2 of 8 phrases, the same 2 every press ("who knows", "abeg who fit"; 3 tries each, others 1; "abeg who fit" retired, 0 leads), then rested 4 hours because the other phrases were used within 3 hours. Groq wrote nothing.
- Fix 1: the 3 hour Groq wait now counts only Groq's own phrases (`lastGroqAt`, `origin = 'groq'`). In 087 the starting phrases blocked it. Fix 2: `dueOpeners` keeps the chosen order (`keepOrder`), so best first / least recently searched run first.
- Feature note `docs/features/088-groq-wait-and-phrase-order.md`. Tests: 215 pass (2 new). `tsc --noEmit`: only the old `business.test.ts` error. NOT run: Vercel build, a live Groq call, a live search.
- A step still has time for about 2 searches (about 15 to 20 seconds each, step stops at 30). The minute timer runs the next step while phrases are due.

## Built before: 087 (Groq phrases for the one search)
- Why the owner saw "all 8 used": the search had only 8 fixed phrases (`SEED_OPENERS` in `catchall-calc.ts`) and a phrase searched in the last 3 hours is not due. Groq's writer (`ai-queries.ts`, feature 060) only fed X; nothing fed the web search.
- Now: `catchall-topup.ts` asks Groq for 8 platform-neutral phrases, from the search's own winners and retired phrases, and saves them as trials (`origin = 'groq'`). One top-up in 3 hours; none while 10 new phrases still wait. Called from `catchall-run.ts` (when fewer phrases are due than a step can search) and from `catchall-switch.ts` (the minute timer, before it decides to rest).
- Rules in `catchall-gen-calc.ts` (tested). Feature note `docs/features/087-groq-phrases-for-search.md`.
- Tests: 213 pass (4 new). `tsc --noEmit`: only the old `business.test.ts` error. NOT run: Vercel build, a live Groq call, a live search.

## Built earlier: 084c, 085, 085b, 085c, 086
- 085: `/admin` has ONE main button "Find leads now" (`control-panel.tsx`, `control-actions.ts`): un-pauses, opens a research (Market Square + X) and runs a web search step. "Stop" stops all. "Automatic" is `engine_control.auto_mode`.
- Web search also steps on the minute timer while a research is open, and on the 30 minute heartbeat when Automatic is ON. Lock in `catchall-switch.ts`.
- 084c: own meter `credit_days.source='search'`, daily cap 170; post date read from the address (`url-date.ts`), undated posts go to Unclear; rest 4 hours only after a whole round with nothing new (`search-step.ts`).
- 085c: junk by address (topic pages, hidden Google redirects skipped). Unclear page has Move junk to rejected with Undo.
- 086: live stream (`log-groups.ts`, `live-log.tsx`); the button always searches the oldest phrases when none is due; skipped results are logged.

## State at build time
- The web search ran live on 2026-12-14 (first run about 20:54 UTC; the owner's presses showed 2 searches per step and 27 of 30 results as noise). The GitHub heartbeat is not confirmed to be calling the site.
- Market Square and X show 1451 of 650 credits today, so their rounds are skipped. Not investigated: why the spend passed the allowance. Look at this before letting the search cover X.
- An old alert "An X slice failed: X query states could not be read (column sources.last_found...)" is on /admin. The column exists; probably stale. Dismiss it and watch whether it comes back.
- Check `GROQ_API_KEY` is set on Vercel. Without it the top-up does nothing (no error).

## Known gaps
1. Time filter: a live `qdr:d3` search returned a post marked "2y". The date checks do the work.
2. Reposts with identical text are skipped by the trigger `leads_skip_duplicate`; a skipped one is still counted as saved.
3. Public text in `lib/site.ts` and `app/page.tsx` still says 28 days, 7/14 day hot and warm, and a phone number in the post. Ask the owner before changing.
4. A snippet that names no city is rejected. Measure on 2 or 3 runs.
5. Check the Firecrawl keys can carry about 170 search credits a day on top of the rest.
6. Replace the Clerk secret key that is in the public repo before launch.
7. The minute-timer top-up runs outside the search lock. Two near-simultaneous calls could both ask Groq; duplicates are ignored by the database, so the cost is one extra Groq call.
8. Groq's phrase rules reject city names only. Neighbourhood words are kept out by the Groq instructions, not by code.

## Next (each gets its own handoff)
1. Owner presses Find leads now again; read the live log: does "Search: Groq wrote ..." appear, are the other phrases searched, do new phrases win or retire? If `GROQ_API_KEY` is missing nothing is logged.
1b. Noise: 27 of 30 results for "who knows" were noise. Look at what a better phrase or less junk looks like before adding more phrases. `who knows` is a winner by seed with 0 leads.
2. Decide with the owner whether to remove `DAILY_PLATFORMS` (`-site:x.com`, `-site:facebook.com`, `-site:nairaland.com`) so the one search also covers X. First look at the 1451 of 650 credit overspend.
3. 084d agent runner that saves (cap 100, 200 or 300, default 100; state in `engine_kv` `agent_run`). Open: agent clicks out of the daily cap or paid separately (suggested: separately).
4. 084f engine comparison (`perCredit`). 5. 084g remove Test niches (move `saveNicheAction` first).
