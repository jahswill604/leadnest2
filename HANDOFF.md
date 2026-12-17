# LeadNest HANDOFF 133 (17 December 2026): feature 136, public lead preview

CURRENT STATE: read `docs/handoffs/LeadNest_Handoff133.md` first. Branch `feature/public-lead-preview`, NOT merged.

---

# LeadNest HANDOFF (Handoff 112, 15 December 2026, feature 109d)

CURRENT STATE: read `docs/handoffs/LeadNest_Handoff112.md` first (then 111, 110, 109). Handoff 108 (onboarding and trial plan) is being built in chunks; chunks 1 to 4 are done on branches 109a, 109b, 109c and 109d (stacked), NOT merged, migrations NOT applied, NOTHING compiled or tested since 109b. Feature notes: `docs/features/109a-onboarding-database.md`, `109b-onboarding-screens.md`, `109c-plan-screen.md`, `109d-gate-and-empty-states.md`.

---

# LeadNest HANDOFF (Handoff 110, 15 December 2026, feature 109b)

CURRENT STATE: read `docs/handoffs/LeadNest_Handoff110.md` first (then 109). Handoff 108 (onboarding and trial plan) is being built in chunks; chunks 1 (database) and 2 (onboarding screens) are done on branches 109a and 109b, NOT merged, migrations NOT applied. Feature notes: `docs/features/109a-onboarding-database.md`, `docs/features/109b-onboarding-screens.md`.

---

# LeadNest HANDOFF (Handoff 97, 15 December 2026, features 096 and 097)

CURRENT STATE: read `docs/handoffs/LeadNest_Handoff97.md` first. It holds the owner's decisions (one blue colour, Free = 1 niche, Pro = more, admin = all, new onboarding, settings and home page) and the build order. Chunk 1 (colour tokens) is built on branch `097-one-colour-tokens` (pull request #3, preview READY, NOT merged yet; the live site is still orange until it is merged). Handoff 96 (public pages redesign, merged) is `docs/handoffs/LeadNest_Handoff96.md`.

---

# LeadNest HANDOFF (Handoff 95, 15 December 2026, features 094 and 095)

CURRENT STATE: read `docs/handoffs/LeadNest_Handoff95.md` first. It covers the launch polish (feed filters, onboarding, Settings, honest copy), the new lead card, Save and the Saved page, the launch blockers (Clerk test keys, secret key in the repo, empty contact email, legal review) and a phone test list. All of it is merged into `main` (pull request #1).
Feature notes: `docs/features/094-launch-polish.md`, `docs/features/095-lead-cards-and-saved.md`.
Not built: email, WhatsApp and Telegram alerts. The Saved tab, Save button and status picker ARE built (table `saved_leads`, no migration).

The rest of this file is the ENGINE state from Handoff 88 (feature 089). It was not changed by 094 or 095.

---

# Engine notes (Handoff 88, 14 December 2026, feature 089)

Older handoffs (81 and before) are downloaded by the owner from the chat; feature notes are in `docs/features/`. All pushes go to `jahswill604/leadnest2`, branch `main`.

## Owner and rules
- Owner: Clyde, iPhone only, dictates messages. Plain words, short answers.
- One small chunk at a time; feature note, this file and a downloadable handoff after every build, without being asked (attach the file in the chat: he cannot see GitHub files there). Push to GitHub as soon as a feature is done. Never claim a test or build that was not run. No lead names, handles or phone numbers in the repo. Never ask for secret keys in chat.
- MANAGE TOKEN CREDIT: read only the files a change needs, make one small chunk per turn, do not re-read what you already hold, keep replies short. Every AI agent continuing this work must do the same.
- Stack: Next.js 15, Clerk, Supabase (ref `ppnarptiwftdgkwstklt` only), Vercel (project leadnest2), Firecrawl key pool, Groq (the owner writes "Grok"; it is Groq). Site https://leadnest2-lk9j.vercel.app.

## Owner's design: ONE search for every platform
The owner does not want a separate search per platform. The web search (`catchall-run.ts`) should cover X and all other social media. Groq's phrases must be platform-neutral. The Firecrawl agent runner (084d) that SAVES leads is NOT built yet (`agent.ts` is the test page "Deep search" only).

## Freshness (owner, 2026-12-14)
Every engine keeps posts for 72 hours (commit 46c8e46), with the same screening. A post already stored is never saved again.

## Built this time: 089 (search rounds: keep going until dry)
Owner's request: the search must not stop after 2 searches. Groq keeps writing new queries and the engine keeps searching until nothing new comes back, then it stops and tries again later, like the Firecrawl agent.
- Why it stopped: a phrase used in the last 3 hours was not due and only 8 phrases existed; Groq was asked once per 3 hours and never mid-run; the timer then stopped quietly or the engine rested 4 hours after one step with nothing new. (A step also fits only about 2 searches, but that is speed, not the stopper.)
- Now (`lib/engine/catchall-round-calc.ts`, rules tested): a ROUND. Every phrase is searched once per round (due = not searched since the round started). When fewer than 4 phrases wait, Groq is asked at once (`topUpCatchall(now, { force: true, words })`: no 3 hour wait, at most 8 asks per round) and is shown how this round's results word their requests (links, handles, phone numbers removed). Any new request (real or unclear) clears the dry count; 6 searches in a row with nothing new end the round; so does having no phrase left and no new phrase from Groq. Only a finished round rests the engine 4 hours; then a new round starts. A round open 12 hours is closed.
- State: round saved in `engine_kv` key `search_round` (not in `search_run`, so `catchall-state` and its tests are untouched).
- `catchall-switch.ts`: the "every phrase used in the last 3 hours" early stop is removed. The step decides.
- Live log lines: "new round", "round: N searched, M in a row with nothing new", "round finished: ...", "phrases are running low, asking Groq", and "GROQ_API_KEY is not set on Vercel" when it is missing.
- Constants the owner can change: `DRY_LIMIT` 6, `MAX_TOPUPS_PER_ROUND` 8, `READY_MIN` 4, `MAX_ROUND_HOURS` 12 (all in `catchall-round-calc.ts`).
- Feature note `docs/features/089-keep-searching-until-dry.md`.
- Tests: the 8 new tests in `catchall-round-calc.test.ts` were run with Node's test runner and pass. NOT run: the full suite, `tsc --noEmit`, the Vercel build, a live Groq call, a live search. `catchall-run.ts` was rewritten by hand and has never been compiled: build it first.

## Built before: 088, 087, 084c, 085, 085b, 085c, 086
- 088: the 3 hour Groq wait counted only Groq's own phrases (`lastGroqAt`); `dueOpeners` keeps the chosen order (`keepOrder`).
- 087: Groq writes 8 platform-neutral phrases for the one search (`catchall-topup.ts`, rules in `catchall-gen-calc.ts`), saved as trials (`origin = 'groq'`).
- 085: `/admin` has ONE main button "Find leads now" (`control-panel.tsx`, `control-actions.ts`): un-pauses, opens a research (Market Square + X) and runs a web search step. "Stop" stops all. "Automatic" is `engine_control.auto_mode`. The web search also steps on the minute timer while a research is open, and on the 30 minute heartbeat when Automatic is ON. Lock in `catchall-switch.ts`.
- 084c: own meter `credit_days.source='search'`, daily cap 170; post date read from the address (`url-date.ts`), undated posts go to Unclear.
- 085c: junk by address (topic pages, hidden Google redirects skipped). Unclear page has Move junk to rejected with Undo.
- 086: live stream (`log-groups.ts`, `live-log.tsx`); the button always searches the oldest phrases when none is due; skipped results are logged.

## State at build time
- The web search ran live on 2026-12-14 (first run about 20:54 UTC; presses showed 2 searches per step and 27 of 30 results as noise). The GitHub heartbeat is not confirmed to be calling the site.
- Market Square and X show 1451 of 650 credits today, so their rounds are skipped. Not investigated: why the spend passed the allowance. Look at this before letting the search cover X.
- An old alert "An X slice failed: X query states could not be read (column sources.last_found...)" is on /admin. The column exists; probably stale. Dismiss it and watch whether it comes back.
- Check `GROQ_API_KEY` is set on Vercel. Without it Groq cannot write phrases (089 now says so in the log).

## Known gaps
1. Time filter: a live `qdr:d3` search returned a post marked "2y". The date checks do the work.
2. Reposts with identical text are skipped by the trigger `leads_skip_duplicate`; a skipped one is still counted as saved.
3. Public text in `lib/site.ts` and `app/page.tsx` still says 28 days, 7/14 day hot and warm, and a phone number in the post. Ask the owner before changing.
4. A snippet that names no city is rejected. Measure on 2 or 3 runs.
5. Check the Firecrawl keys can carry about 170 search credits a day on top of the rest.
6. Replace the Clerk secret key that is in the public repo before launch.
7. Groq's phrase rules reject city names only. Neighbourhood words are kept out by the Groq instructions, not by code.
8. Short ask phrases are a small space. Groq will run out of new ones; the dry rule then ends the round. If rounds end too early, the phrases need niche or place words (ask the owner first).
9. Still about 2 searches per step (30 second step, 15 to 20 seconds per search).

## Next (each gets its own handoff)
1. Build and deploy 089 (fix any compile error first), owner presses Find leads now, read the live log: does "new round" appear, does Groq write phrases mid-round, how many searches before "round finished", do the 4 hour rest and the next round happen?
2. Speed: run 2 or 3 searches at the same time inside a step.
3. Noise: 27 of 30 results for "who knows" were noise. Look at what a better phrase or less junk looks like.
4. Decide with the owner whether to remove `DAILY_PLATFORMS` (`-site:x.com`, `-site:facebook.com`, `-site:nairaland.com`) so the one search also covers X. First look at the 1451 of 650 credit overspend.
5. 084d agent runner that saves (cap 100, 200 or 300, default 100; state in `engine_kv` `agent_run`). Open: agent clicks out of the daily cap or paid separately (suggested: separately).
6. 084f engine comparison (`perCredit`). 7. 084g remove Test niches (move `saveNicheAction` first).
