# LeadNest Handoff 49 (13 December 2026, 075 live, 076 part 1 done, 076 part 2 built, not yet live)

This replaces Handoff 48. It keeps everything in 48 and adds feature 076 part 2 (the daily add of 5 new searches), built by the chat assistant through the GitHub connector on branch `076-window-7days`.

## What is next and what has been done

**Next: (1) your coding agent runs `npm test` and `tsc`, then publishes branch `076-window-7days` (the 7 day window and the daily add are both on it). (2) After deploy, wait for one heartbeat and check that 5 new rows with `origin='daily'` and status `proposed` appear in `sources`. (3) Build the review screen with the manual/automatic switch. (4) Build the run on all 5 platforms with the winner and blacklist rule (planned 077 and 078). (5) Website and forum searches (080). (6) Delete the old engines after checking nothing needs them.**

**Done in this session (076 part 2):** `lib/engine/daily-add-calc.ts` (the plain rules and the list of 36 states plus FCT), `lib/engine/daily-add.ts` (reads the stored searches, asks the AI for new phrases, saves 5 rows), a hook in `app/api/engine/run/route.ts` (runs on the 30 minute heartbeat, one batch per 20 hours), a switch `DAILY_ENABLED` in `lib/engine/switches.ts`, tests in `lib/engine/daily-add-calc.test.ts`, and the note `docs/features/076b-daily-add.md`.
- Phrases: AI-written (only if `GROQ_API_KEY` is set) plus the winning phrases plus a base list. Rules: 1 to 4 words, finished, no place, plain letters.
- Places: one state per search, 5 states a day, rotating. Spellings are in `PLACES`. **The list is from knowledge and has not been checked: check it.**
- No repeats: a phrase and place pair stored on any platform in any status (blacklisted too) is never added again.
- Status of new rows: `proposed` while `engine_control.new_searches_auto` is false (it is false now). They run only when it is true (status `trial`).
- Checked: the 8 pure tests pass (run in the chat sandbox on a copy with Node). NOT checked: `npm test`, `tsc`, the database write, the live heartbeat, the Groq call.
- Known limit: `x-pick.ts` runs trial searches only if they end in "Port Harcourt", so a trial search for another state will not run until the all-platform run (077/078) is built. Proposed rows are not picked at all.

**Done earlier in 076 (part 1) and 075:** see below, unchanged from Handoff 48.

## Newest decision (owner, 13 December 2026, replaces "add on top of the 32,000")
Keep only the winning searches. Every day add about 5 new searches in the same shape as the winners (a quoted phrase plus a quoted place, for example "I need" "Port Harcourt"), run them, blacklist any that find nothing, keep any that find real leads. Cover all states, not only Port Harcourt. This answers the open question about places.
**Done (076 part 1):** backup table `sources_backup_20261213`; deleted all non-winner searches; now 18 X winners, 3 Instagram winners, 2 X cursor rows (never delete) and 124 website rows remain. The engine's own generators (AI top-up, copy to other platforms, deep-web) are off with `AUTO_TOPUP = false` in `lib/engine/switches.ts`. Verified live, no regrowth. **075 is live:** the minute timer works (a call was accepted and steps advanced; GitHub heartbeat run is green with the new secret). Real site address: https://leadnest2-lk9j.vercel.app.
**076 part 2 (daily add-5) is now built, see the top of this file.** Still to build: run on all 5 platforms with the 1 week window, blacklist (flag, not delete) when none of the platforms found a real lead, winners run once a day, review screen.

## 075 The 508 error (built and live)
Cause: `kickResearch` made the app call its own `/api/engine/run?chain=1`; Vercel answered 508 (95 times in 24 hours), likely loop protection.
Built: the self-call is removed (`runOneStep` runs one step and stops). A Supabase pg_cron job `engine-tick` runs every minute and calls the route (`?chain=1`) only while a research is open, not paused and no step holds the lease. GitHub stays as backup and for the daily start. Migration `20261213104052_engine_minute_tick.sql` is applied. Vault has `engine_url` and `engine_trigger_secret` (new secret, also set in Vercel and GitHub by the owner).
Checked: type check (one old error in `business.test.ts`), `npm test` 115 pass and 1 old failure (`bonus.test.ts`), `engine_tick()` run once live. Live check: the timer call answered 202 and the research steps advanced.
Trade-off: at most one step per minute. 750 steps take about 12.5 hours. Some steps hit Vercel's 60 second limit. One hour is about 60 steps. Plan every batch below around that.

## Decisions made with the owner (follow these)

### How searches are built
- A search is a short ask phrase plus a place, for example "I need" + "Port Harcourt". The phrase has **no niche**. The AI decides the niche of each post it finds, and the engine uses that.
- Phrase rule from 074 stays: at most 4 words, and the phrase does not end in a, an, the, reliable, good or trusted.
- New searches are added **on top of** the existing 32,000. Nothing is replaced. (The owner first said replace, then changed to add everything together.) Newest decision above: only winners stay and 5 are added a day.
- The place can be a city, a state or any name people use for it (aliases such as PH, Portharcourt, Garden City, Rivers State). The phrase list does not depend on a state, so it works for any state.

### The run plan
1. **Winners run once a day.** All winners run first each day, on **all 5 social platforms** (X, Instagram, Facebook, Reddit, TikTok), with a **1 week** time window.
2. **Every hour** the engine takes searches that are not winners and runs each one **once**, on all 5 social platforms, with the 1 week window. Reason for 1 week: the 13 December X test found 2 posts with a 1 day window and 9 with 1 week for the same phrase "looking for". A 1 day window would wrongly blacklist good searches.
3. **No lead on any platform means blacklisted.** A search is blacklisted only after **all 5 social platforms** were searched and none found a lead. The blacklist shows how many platforms were searched (for example "5 of 5").
4. **A lead on any platform makes it a winner.** It joins the winners list and runs daily from the next day.
5. **Blacklisted searches never run again** unless the owner unblacklists them. At the **end of each month** the owner can unblacklist searches to retry them the next month.
6. **Only real leads count.** A lead counts only after the AI confirms the post is a real ask from a person (not an ad, not a seller, not spam).
7. **Websites and public sites follow the Excel sheet** (see "Files made"). Website results are counted **separately** from the 5 social platforms.
8. **Run order inside an hour:** untested searches with the fewest runs first. With about 60 steps an hour, 32,000+ searches take weeks to test. That is expected.

### Blacklist rules and the admin page
- **Never delete, only flag.** A blacklisted search stays in the database with: the phrase, place, how many platforms were searched, number of runs, leads found, the date it was blacklisted, and a reason.
- The owner's admin side shows the blacklist with an **Unblacklist** button. Unblacklisting resets that search's counters so it runs again.
- Owner may later want a "unblacklist all" or a filter by month. Ask before building extras.
- It is not known whether an admin area already exists in the app. **Check.** The dashboard Settings page is read-only. Do not assume an admin page is there.

### No duplicates
- A post must be saved **once**. Use platform plus the platform's post ID as a unique key, and skip a post that is already stored.
- A repeat find still counts as a **hit** for the search that found it again, so a good search is not blacklisted just because another search saved the post first.
- Not checked: whether the database already has a unique key on posts or leads. **Check this first.**
- Do not put lead names, handles or phone numbers in the repo.

### AI query generation
- The owner first said there was no point having the AI generate queries. Later (13 December) he asked for the daily 5 to be written by the AI in the style of the winners, so the daily add uses the AI for phrases only (code builds the search and checks it).
- Keep a log of every run (phrase, place, platform, time, leads found) and keep winners and blacklisted searches separate. Later, the owner may give the AI the winners and the blacklist as examples so it improves.
- Keep a switch (manual mode) to pause the automatic runs.

## Build plan (proposed feature numbers, owner has not approved the numbers)
Work in small chunks. For each chunk say what will be built and wait for "go".

| No. | What | Notes |
|---|---|---|
| 075 | Fix the 508 error | Built and live. |
| 076 | Winners only, then daily add of 5 | Part 1 live. Part 2 built on branch `076-window-7days`, not live. |
| 077 | Daily winners run | All winners, all 5 platforms, 1 week window, once a day. |
| 078 | Hourly test run | Untested searches, each once, all 5 platforms, 1 week window. Promote or blacklist after the run. |
| 079 | Admin review and blacklist page | Approve or reject proposed searches, manual/automatic switch, blacklist list, Unblacklist button. Monthly review. |
| 080 | Website and public-site searches | Follow the Excel sheet. Counted separately from social. |

After that, return to the order in Handoff 45: run research and check results, lead detail and Save (chunk 20), Saved page (chunk 21), in-app alerts, email alerts (chunks 31 and 32), more and better sources.

## Files made earlier
`LeadNest_100_city_examples.xlsx` (given to the owner). Sheets: Winning phrases (15 distinct, 36 leads), Phrase bank (133 phrases), Platform rules, Website queries, 100+ sites (109, 22 seen in research, the rest from knowledge and must be opened once to check), Site batches, More sites (24 open-web patterns), 100 examples, City names, States (36 states plus FCT, from knowledge, check them).

## What was found about the platforms (research, not tested on this engine)
- **X:** exact phrase in quotes works. The location operators (near:, within:) no longer work, so the place must be a word in the post.
- **Reddit:** quotes, title: and selftext: work. It matches words, not synonyms. Pidgin phrases find little.
- **Instagram:** no operators and no exact phrase. Loose matching on captions. Google site:instagram.com can reach some public posts.
- **Facebook:** public post search is loose. No real date search. Public groups are the best source.
- **TikTok:** loose matching on captions, on-screen text and speech.
- **Websites:** Google operators work (site:, intitle:, inurl:, quotes, after:). Best place for Naija pidgin: Nairaland through Google site:nairaland.com.
- Classifieds and property sites are mostly sellers. Forums and Q&A sites are where askers are.

## Not checked (do not claim these)
- 076 part 2 was not type checked, not tested with `npm test` and not run live. The state list in `PLACES` is from knowledge.
- No research round has run since 074, so more leads are not proven.
- The platform ratings in the Phrase bank are from how search works, not from tests.
- 87 of the 109 sites, the State towns, and the extra city names are from knowledge, not checked live.
- Whether the database already blocks duplicate posts, and whether an admin area exists, are unknown.
- Google may ignore very long queries and may show a captcha for many automatic searches. Check each platform's terms before scaling. Official access (X API, Reddit API) is safer than scraping search pages.

## Where the project is
| Phase | Status |
|---|---|
| 1-5: setup, website, login, onboarding, database | Built (password reset untested) |
| 6: dashboard | Partly: feed in code, Saved is a placeholder, Settings read-only |
| 7: lead engine | Built; 508 fix live; daily add built (not live); run plan for 5 platforms not built |
| Unclear page (072-073h) | Built and deployed; live page not checked |
| 8: social connect and alerts | Not started |
| 9: testing and launch | Not finished |

## Open items
- Owner decisions still open: websites credit share (25% or 50%), trial searches filling every slot, category Other, alert channel, 24 hour rule versus 28 day life.
- Unclear page: keep or delete the unused auto-apply code; cause of the "0 of 674 shown" is not confirmed.
- Feature notes are missing for some numbers, including 068 to 070c.
- **Before launch:** replace the Clerk secret key that is in the public repo, and keep the new one only in Vercel.

## For the next AI agent
- App: finds fresh requests from real people in Port Harcourt and alerts users by category. The owner wants it to work for any state.
- Repo `jahswill604/leadnest2` (public). Site https://leadnest2-lk9j.vercel.app. Supabase ref `ppnarptiwftdgkwstklt`. Never touch the owner's other projects.
- Stack: Next.js 15, Clerk, Supabase, Vercel, Firecrawl, Groq.
- Token credit: spend as little as you can (read only the files you need, no long outputs). The owner asked every agent to do this.
- Work style: after every feature, push to the same repo, add a note in `docs/features/`, update `HANDOFF.md`, and give the owner a downloadable handoff file in chat (he cannot open GitHub files in the chat).
- Read `HANDOFF.md` and `docs/features/` first. Check the database too: it can be ahead of the repo.
- Owner: Clyde, iPhone only, dictates messages (so words can be misheard; confirm the meaning if a sentence is unclear). Use plain words.
- One small chunk at a time. Say what you will build and wait for "go".
- Only short searches. Delete long ones; do not park them.
- Backup the 32,000 searches to a file before any change. Deleted searches cannot be restored through the app.
- Never claim a build or test that was not run. No lead names, handles or phone numbers in the repo.
