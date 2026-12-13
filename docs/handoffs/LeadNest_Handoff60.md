# LeadNest Handoff 60 (13 December 2026, 082d platform coverage and live credit meter)

This replaces Handoff 59. Read "For the next AI agent" at the bottom first.

## What is next and what has been done

**Next:**
1. **Owner:** wait for the Vercel build of 082d (commit eddca30), open `/admin/test-niches`, press **All niches, Port Harcourt (up to 200 credits)**, keep the screen open, and send screenshots of: the live feed box, the bold "Credits used" line, the "Capped run check" line, and the tally (credits, kept requests, credits per kept request, found and kept per niche, niches with no result).
2. **Next agent, from that run:** (a) did the agent now visit every platform group (check the "Searching:" and "Opening:" lines)? (b) did the credit meter move during the run, or stay at 0 until the end (then Firecrawl does not report credits mid-run and a one-by-one count is not possible)? (c) read the raw "Usage: {...}" lines in the feed to learn the real field names and, if they carry credits, show them in the meter; (d) did a capped run keep its results? (e) is 200 credits enough for 9 niches (credits per niche, niches skipped)? Then set the cap (a bigger cap for Port Harcourt was suggested).
3. Then build the daily scheduler (owner agreed the plan; needs "go"): server cron with state in the database; daily pool 800 credits; 200 per job with unused credits rolling to the next job and a ceiling per job (suggested 400); one job = one city with all niches, starting with Port Harcourt; skip a city after several empty jobs; stop the day after several empty jobs in a row; one job at a time (free plan: 2 agent requests per minute); results saved only after owner approval.
4. Optional, needs "go": put the stronger single-niche prompt (15 ways to ask, at least 30 searches, `site:` searches) into `buildBrief` for the old "Agent search" button. It is NOT in the app. The owner was given the text in chat.
5. Rename or keep the "Agent search" button (name clash with 070b is resolved by the new name). Add working sources to the main research only when the owner says so.
6. Instagram rejected-text and price-question changes: still not built.

**Owner rule:** give a downloadable handoff for anything built.

## Built: 082d (this session, after 082c)
Owner reported the first all-niches run searched only X, Facebook and Nairaland, and asked for a live credit count.
- Likely cause (not proven; the run's trace was not read): the brief said "cover every source" but gave 200 credits and asked for 3 searches per niche, so the agent spent them on the fastest sites. Instagram, TikTok and Facebook are mostly behind logins and the agent never logs in, so few results from them is expected anyway.
- `lib/engine/agent.ts` `buildAllNichesBrief`: Pass 1 (about 40% of the budget) must visit every platform group at least once with mixed-niche searches; Pass 2 goes niche by niche, at least 2 searches each; at most a third of effort on one niche and a quarter on one platform. Groups: X, Facebook, Instagram, TikTok, Reddit, Nairaland, Quora and Q&A, other forums and boards, classifieds "wanted", blogs and comment sections. Length about 4,800 characters (already-found list still fits under 10,000).
- `traceLines`: `usage.recorded` events now show as "Usage: {raw fields}" lines so the real field names can be read.
- `deep.tsx`: bold meter "Credits used: N (this job: X of cap)" refreshed every 4 seconds from the job status. Only as fresh as Firecrawl reports it.
- Tests: 147 of 147 pass locally (Node 22). Type check: only the old error in `business.test.ts`. Vercel build and a live run not seen. Note `docs/features/082d-platform-coverage-and-credit-meter.md`.

## Built: 082c
Owner asked for a detailed prompt for the agent, then how to cover all cities and niches within 800 credits a day. Agreed plan and numbers (estimates, not measured): one job = one city with all niches; 37 cities means 37 jobs per pass, at most 7,400 credits at a 200 cap, about 9 to 10 days at 800 a day. Risk: 200 credits over 9 niches is about 22 credits per niche, so depth may be thin. One niche across all 36 states was rejected (about 5 credits per state, local place names do not fit the 10,000 character prompt).
- `lib/engine/agent-limits.ts`: `ALL_CAP = 200`.
- `lib/engine/agent.ts`: `buildAllNichesBrief` (all niches, budget line, 3 searches per niche minimum, tag each result with its niche); `AgentItem.niche`; schema field `niche`.
- `app/admin/test-niches/deep-actions.ts`: `startAllNichesAction`; `screenDeepAction` keeps the niche.
- `app/admin/test-niches/deep.tsx`: button "All niches, Port Harcourt"; tally; capped-run check line.
- Tests: 10 agent tests and the full suite (147) pass locally with Node 22. Type check: only the old error in `business.test.ts`. Vercel build and a live run not seen. Note `docs/features/082c-all-niches-job.md`.
- The long prompt text given to the owner in chat is the same idea as `buildBrief` with a stronger plan step (15 ways to ask, at least 30 searches, `site:` searches). It was NOT put into `buildBrief`; the owner has not said "go" for that.

## Built: 082 (commits 764cad3 and 2709b98, pushed to main)
Test page only. Nothing is saved to leads. The main research is unchanged.
- `lib/engine/agent.ts`: strict brief for the Firecrawl agent (Port Harcourt, customers not sellers, last 7 days, link + exact words + date or empty, never guess, public pages only, skip links already found), result schema, `startAgent` (POST /v2/agent, first key that accepts it), `agentStatus` (GET /v2/agent/{id}, asks each key until one knows the job), `readStatus`, `readItems`, `roundCap`.
- `lib/engine/agent-limits.ts`: 800 credits per round, 1,500 per button press, 3 rounds at most, 50 minimum to start a round.
- `lib/engine/page-read.ts`: `dateFromUrl` and `dateFromPage` moved here so Search everywhere and Deep search share them. `lib/engine/ask-phrase.ts`: `thingFromAsk` shared the same way.
- `app/admin/test-niches/deep-actions.ts`: start, poll and screen actions. Each result is checked: skip links already saved, skip ones older than 7 days by the agent's date, run the same request and city checks as Search everywhere, then open the page and read the real date (page date wins over the agent's date). Credits are counted once when a job ends.
- `app/admin/test-niches/deep.tsx` and `page.tsx`: the "Deep search (agent)" box with a log, a **Continue** button after a cap or round stop, and results in the same format as Search everywhere.
- The loop is run by the screen, not the agent: rounds send the links already found; it stops when a round finds nothing new, at 3 rounds, at 1,500 credits, or at the daily cap.
- Owner approved caps on 13 December: 800 per round, 1,500 per press, daily cap stays on.
- **Tests:** the previous session reported the new tests (`agent.test.ts`, `ask-phrase.test.ts`) pass. I did not run them. Type check, full suite, Vercel build and a live agent run were NOT seen by me.
- **Not done in 082:** feature note and `HANDOFF.md` were missing; added now (note `docs/features/082-deep-search-agent.md`).

## Built after the first run: 082a (commit 401c73b)
First real run (query `need a plumber`): the agent "finished" with 0 found and 0 credits. The cause is not known (free daily run, agent found nothing, or the answer was in a shape the app dropped).
- `lib/engine/agent.ts`: answer rows are read with close field names (link, text, date ...); rows that are dropped are counted; credits read from `creditsUsed` or `credits_used`; an empty answer now carries a `note` with the field names and the first 300 characters of the answer; the brief now says: return every candidate, even if unsure of the date, and do not return an empty list just because a site needs a login.
- `deep.tsx`: the log shows seconds taken and that note. Button and heading renamed "Agent search" (name clash with 070b).
- Tests: 7 tests in `agent.test.ts` pass locally with Node 22 (5 old, 2 new). Type check, full suite and Vercel build not run by me.
- Correction to the risk below: the code already reads `partial` and treats a credit-limit failure as "stopped". Failed runs are not billed per Firecrawl docs.
- Next: owner presses Agent search again and sends the log, especially the "Agent answer held ..." line.

## Built after that: 082b (commit 1ac18b4)
Owner asked: behave like the Firecrawl playground, give it more context, and stream what it is doing.
- **Live activity:** the screen polls every 4 seconds and shows Firecrawl's run trace (`GET /v2/agent/{id}/trace`, the playground's own feed): planning, reasoning summaries, searches, pages opened, helper agents, problems, and how the run ended (outcome can be "refused"). Code: `traceLines`, `agentPoll` in `lib/engine/agent.ts`; `pollDeepAction(jobId, since, tail)`; live box in `deep.tsx`.
- **Playground-like start:** `effort: medium`, `exchange: { enabled: true }`, browsing from Nigeria; retried without extras on a 400.
- **Fuller brief:** who LeadNest is, good lead and not-a-lead examples, plan first, many queries, read comments, do not stop after the first batch.
- Tests: 8 pass locally (Node 22). Type check, full suite, build not run by me. Live feed never seen against the real trace; exact field names inside real tool events are guessed from the docs (falls back to "Using <tool>").
- Note `docs/features/082b-live-agent-activity.md`.

## Risks and open checks (from reading the code against Firecrawl's agent docs)
- Firecrawl docs say a run that hits its `maxCredits` reports status `failed` when polled; `credit_limit_reached` with `partial` is described for thread reads. `readStatus` only keeps partial results if the answer has `partial` or the error text mentions credit. If the first capped run returns nothing, this is the place to fix (also read `data` on a failed run).
- Not confirmed: whether the 5 free agent runs a day count per key or per account; the owner's own past runs cost 400 to 800 credits.
- The agent's quotes are only as good as the agent: every result is re-checked by the app and the date is re-read from the page, but an "Unclear" or "date unknown" row needs the owner's eyes.
- Free plan allows 2 agent requests per minute; a "per-minute limit" error means wait and press again.

## Leftovers scan (owner asked; nothing was removed)
GitHub code search returned no results (index not ready), so this comes from reading files and the folder list.
- **Name clash:** the main engine already has a "deep web search" from feature 070b (`lib/engine/deep-search.ts`, `deep-calc.ts`, platform `deep-web`, log lines "Deep search: ..."). The new button is also called "Deep search". Suggest renaming the new button to "Agent search".
- Nothing becomes unused because of 082. These only become candidates if the agent proves better in tests: Search everywhere on the test page, and the web-search channels `deep-search.ts` (070b), `other-search.ts`/`other-run.ts`.
- `detectCity` in `cities.ts` is kept only for its tests (079a note). `AUTO_TOPUP=false` leaves the automatic search writers off but still in the code.
- `HANDOFF.md` mentioned `page-date.ts` for the date code; the shared helpers now sit in `page-read.ts` (which uses `page-date.ts`). Both are in use.

## Built earlier
- 081e (read real dates from pages, test page), 081d (7-day rule, dedupe, Retry), 081c, 081b, 081a (test niches and Search everywhere). See Handoff 57 and `docs/features/`.
- 080 daily cap on, bonus today only; 079a and 079b one city rule; 076 winners only.

## Decisions made with the owner (follow these)
1. Every source gets the same intent and city scan.
2. Clear and Port Harcourt: shown to users. Clear and another city: saved, hidden. Unclear: the owner's Unclear list.
3. A post naming more than one city: the AI decides; it is not rejected.
4. Onboarding stays Port Harcourt only for now.
5. Test other niches to see whether real leads exist.
6. The daily credit cap is on; added credits are for today only (080).
7. Accept posts up to 7 days old, never save the same post twice; open undated results to read the real date.
9. **Daily agent plan (13 December):** pool of 800 credits a day, 200 per job, unused credits roll to the next job (with a ceiling), one job = one city with all niches, start with Port Harcourt, stop after several empty jobs.
8. **Deep search (13 December):** agent in rounds, test page first; caps 800 per round, 1,500 per press; show credits per round; Continue button; nothing saved until the owner approves.

## Build plan
| No. | What | Status |
|---|---|---|
| 079a, 079b, 080 | City rule; Market Square; daily cap | Built; live not checked |
| 081a to 081e | Test niches, Search everywhere, 7-day rule, page dates | On main; live not checked |
| 082, 082a, 082b | Agent search with the Firecrawl agent (test page) | On main; build and live run not seen |
| 082c, 082d | All-niches job for Port Harcourt with tally, platform coverage, live credit meter (test page) | On main; build and live run not seen |
| 083 | Daily agent scheduler (800 a day, 200 per job, rollover) | Planned, needs owner "go" |
| 081 | Other niches and other states | Niche trials only |
| 076 part 2 | Daily 5 new searches | On branch `076-window-7days` |

## Open items
- Rename the new button (name clash with 070b) and check capped-run results.
- Move the main research to the 7-day rule (needs owner "go").
- Website share 25% or 50%.
- Check onboarding and settings cannot pick another city.
- Category Other, alert channel, 24 hour rule versus 28 day lead life.
- **Before launch:** replace the Clerk secret key that is in the public repo.

## For the next AI agent
- App: finds fresh requests from real people in Port Harcourt and alerts users by category.
- Repo `jahswill604/leadnest2`, branch `main` (public). Site https://leadnest2-lk9j.vercel.app. Supabase ref `ppnarptiwftdgkwstklt`. Never touch the owner's other Supabase projects.
- Stack: Next.js 15, Clerk, Supabase, Vercel, Firecrawl (8-key pool), Groq.
- Owner: Clyde, iPhone only, dictates messages. Plain words, short answers.
- Rules: one small chunk at a time; say what you will build and wait for "go"; push to `main`; feature note, `HANDOFF.md` and a downloadable handoff after every feature, without being asked. Never claim a test or build that was not run. No lead names, handles or phone numbers in the repo. Never ask for secret keys in chat.
