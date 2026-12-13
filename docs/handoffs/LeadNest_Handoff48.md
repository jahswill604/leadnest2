# LeadNest Handoff 48 (13 December 2026, 075 live, 076 part 1 done)

This replaces Handoff 47. **Update: the owner changed the search plan (see "Newest decision").** This also replaces Handoff 46. It keeps the plan agreed in 46 and records feature 075 (the 508 fix), which is now built. The new search plan (076 to 080) is still a decision, not built.

## What is next and what has been done

**Next: the owner saves the trigger secret in Supabase Vault (see 075 below), then check one research runs step by step. Then build the new search plan (features 076 to 080). Then lead detail with a Save button (chunk 20).**

**Done in this session:** 075 built (see below). Earlier in the day: research and planning. The owner and the agent agreed how searching, winners, blacklisting and duplicates should work (see "Decisions"). One Excel file was made with phrases, cities, platforms and sites (see "Files made").

**Done earlier (from Handoff 45):** 074, only short searches. About 173,000 long searches were deleted. About 32,000 short searches remain, including all 18 X winners and 3 Instagram winners. The database trigger `block_long_query` on `sources` skips any long search on insert.

## Newest decision (owner, 13 December 2026, replaces "add on top of the 32,000")
Keep only the winning searches. Every day add about 5 new searches in the same shape as the winners (a quoted phrase plus a quoted place, for example "I need" "Port Harcourt"), run them, blacklist any that find nothing, keep any that find real leads. Cover all states, not only Port Harcourt. This answers the open question about places.
**Done (076 part 1):** backup table `sources_backup_20261213`; deleted all non-winner searches; now 18 X winners, 3 Instagram winners, 2 X cursor rows (never delete) and 124 website rows remain. The engine's own generators (AI top-up, copy to other platforms, deep-web) are off with `AUTO_TOPUP = false` in `lib/engine/switches.ts`. Verified live, no regrowth. **075 is live:** the minute timer works (a call was accepted and steps advanced; GitHub heartbeat run is green with the new secret). Real site address: https://leadnest2-lk9j.vercel.app.
**Next (076 part 2, needs owner "go"):** daily add-5 across all states (phrases from the winners, places from the Excel sheet "States"), all 5 platforms, 1 week window, blacklist (flag, not delete) when none of the platforms found a real lead, winners run once a day. Note `docs/features/076-winners-only.md`.

## 075 The 508 error (built and live)
Cause: `kickResearch` made the app call its own `/api/engine/run?chain=1`; Vercel answered 508 (95 times in 24 hours), likely loop protection.
Built: the self-call is removed (`runOneStep` runs one step and stops). A Supabase pg_cron job `engine-tick` runs every minute and calls the route (`?chain=1`) only while a research is open, not paused and no step holds the lease. GitHub stays as backup and for the daily start. Migration `20261213104052_engine_minute_tick.sql` is applied. Vault has `engine_url` and `engine_trigger_secret` (new secret, also set in Vercel and GitHub by the owner).
Checked: type check (one old error in `business.test.ts`), `npm test` 115 pass and 1 old failure (`bonus.test.ts`), `engine_tick()` run once live. Live check: the timer call answered 202 and the research steps advanced.
Trade-off: at most one step per minute. 750 steps take about 12.5 hours. Some steps hit Vercel's 60 second limit. One hour is about 60 steps. Plan every batch below around that.

## Decisions made with the owner (follow these)

### How searches are built
- A search is a short ask phrase plus a place, for example "I need" + "Port Harcourt". The phrase has **no niche**. The AI decides the niche of each post it finds, and the engine uses that.
- Phrase rule from 074 stays: at most 4 words, and the phrase does not end in a, an, the, reliable, good or trusted.
- New searches are added **on top of** the existing 32,000. Nothing is replaced. (The owner first said replace, then changed to add everything together.)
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
- **Off for now.** The owner said there is no point having the AI generate queries yet.
- Keep a log of every run (phrase, place, platform, time, leads found) and keep winners and blacklisted searches separate. Later, the owner may switch AI query generation on and give the AI the winners and the blacklist as examples so it improves.
- Keep a switch (manual mode) to pause the automatic runs.

## Build plan (proposed feature numbers, owner has not approved the numbers)
Work in small chunks. For each chunk say what will be built and wait for "go".

| No. | What | Notes |
|---|---|---|
| 075 | Fix the 508 error | Built and live. |
| 076 | Import the new searches and mark each search's status | Backup first. Add new short searches on top of the 32,000. Add status (untested, winner, blacklisted), runs, leads, platforms searched. Check the unique key for posts. |
| 077 | Daily winners run | All winners, all 5 platforms, 1 week window, once a day. |
| 078 | Hourly test run | Untested searches, each once, all 5 platforms, 1 week window. Promote or blacklist after the run. |
| 079 | Admin blacklist page | List, counts, date, Unblacklist button. Monthly review. |
| 080 | Website and public-site searches | Follow the Excel sheet. Counted separately from social. |

After that, return to the order in Handoff 45: run research and check results, lead detail and Save (chunk 20), Saved page (chunk 21), in-app alerts, email alerts (chunks 31 and 32), more and better sources.

## Files made in this session
`LeadNest_100_city_examples.xlsx` (given to the owner, also used as the source for the import). Sheets:
- **Winning phrases:** the 15 distinct winning phrases and their lead totals (36 leads).
- **Phrase bank:** 133 phrases with no city and no niche, each with status and ratings per platform. All pass the 074 rule.
- **Platform rules:** how each platform searches and a query shape for each.
- **Website queries:** a ready query per phrase for page titles, page text, Nairaland and Reddit through Google.
- **100+ sites:** 109 public sites, each with a query. 22 were seen in research, the rest are from knowledge and **must be opened once to check**.
- **Site batches:** the same sites in groups of 8, one query per group.
- **More sites (open web):** 24 query patterns that find forums and sites not on a fixed list (forum words in the address, forum software names, Nigerian and other country domains, big sites removed).
- **100 examples:** 100 phrase + place examples in the shape of the winners.
- **City names:** each main city with its names and abbreviations.
- **States:** 36 states plus FCT with capitals and towns (from knowledge, check them).

## What was found about the platforms (research, not tested on this engine)
- **X:** exact phrase in quotes works. The location operators (near:, within:) no longer work, so the place must be a word in the post.
- **Reddit:** quotes, title: and selftext: work. It matches words, not synonyms. Pidgin phrases find little.
- **Instagram:** no operators and no exact phrase. Loose matching on captions. Google site:instagram.com can reach some public posts.
- **Facebook:** public post search is loose. No real date search. Public groups are the best source.
- **TikTok:** loose matching on captions, on-screen text and speech.
- **Websites:** Google operators work (site:, intitle:, inurl:, quotes, after:). A thread title is often the ask itself. Best place for Naija pidgin: Nairaland through Google site:nairaland.com. Nairaland's own search box was not tested.
- Classifieds and property sites are mostly sellers, so they give fewer real requests. Forums and Q&A sites are where askers are.

## Not checked (do not claim these)
- No research round has run since 074, so more leads are not proven.
- The platform ratings in the Phrase bank are from how search works, not from tests.
- 87 of the 109 sites, the State towns, and the extra city names are from knowledge, not checked live.
- Project tests were not run.
- Whether the database already blocks duplicate posts, and whether an admin area exists, are unknown.
- Google may ignore very long queries and may show a captcha for many automatic searches. Check each platform's terms before scaling. Official access (X API, Reddit API) is safer than scraping search pages.

## Where the project is
| Phase | Status |
|---|---|
| 1-5: setup, website, login, onboarding, database | Built (password reset untested) |
| 6: dashboard | Partly: feed in code, Saved is a placeholder, Settings read-only |
| 7: lead engine | Built; 508 fix built, secret to be saved; new run plan not built |
| Unclear page (072-073h) | Built and deployed; live page not checked |
| 8: social connect and alerts | Not started |
| 9: testing and launch | Not finished |

## Open items
- Owner decisions still open: websites credit share (25% or 50%), trial searches filling every slot, category Other, alert channel, 24 hour rule versus 28 day life.
- Owner to confirm: how many places to attach to the new phrases at first (the phrase bank has no place; the import needs phrase + place pairs).
- Unclear page: keep or delete the unused auto-apply code; cause of the "0 of 674 shown" is not confirmed.
- Feature notes are missing for some numbers, including 068 to 070c.
- **Before launch:** replace the Clerk secret key that is in the public repo, and keep the new one only in Vercel.

## For the next AI agent
- App: finds fresh requests from real people in Port Harcourt and alerts users by category. The owner wants it to work for any state.
- Repo `jahswill604/leadnest2`, branch `main` (public). Site https://leadnest2-lk9j.vercel.app. Supabase ref `ppnarptiwftdgkwstklt`. Never touch the owner's other projects.
- Stack: Next.js 15, Clerk, Supabase, Vercel, Firecrawl, Groq.
- Read `HANDOFF.md` and `docs/features/` first. Check the database too: it can be ahead of the repo.
- Owner: Clyde, iPhone only, dictates messages (so words can be misheard; confirm the meaning if a sentence is unclear). Use plain words.
- One small chunk at a time. Say what you will build and wait for "go". Push to `main`.
- After every feature: a note in `docs/features/`, update `HANDOFF.md`, and give a downloadable handoff in this layout.
- Only short searches. Delete long ones; do not park them.
- Backup the 32,000 searches to a file before any change. Deleted searches cannot be restored through the app.
- Never claim a build or test that was not run. No lead names, handles or phone numbers in the repo.
