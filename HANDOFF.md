# LeadNest HANDOFF (Handoff 71, 14 December 2026, feature 082o)

The full history file is LeadNest_Handoff71.md (the owner downloads it from the chat). This repo copy holds what the next AI agent needs first. Work the same way: push to this repo (`jahswill604/leadnest2`, branch `main`) after every feature, update this file, and manage token credit (short answers, few tool calls, no repeated reads).

## Owner and rules
- Owner: Clyde, iPhone only, dictates messages. Plain words, short answers.
- One small chunk at a time; say what you will build and wait for "go" (the owner said "go" for 082o); push to `main`; feature note, this file and a downloadable handoff after every feature, without being asked. Never claim a test or build that was not run. No lead names, handles or phone numbers in the repo. Never ask for secret keys in chat.
- Stack: Next.js 15, Clerk, Supabase (ref `ppnarptiwftdgkwstklt`; never touch the owner's other projects), Vercel, Firecrawl (8-key pool), Groq. Site https://leadnest2-lk9j.vercel.app.
- App: finds fresh requests from real people in Port Harcourt (last 7 days on the test page, 14 days in the main app) and alerts users by category.

## Built: 082o (commits e16eea4, 3be0a92, 8807c49)
All-niches agent rounds on `/admin/test-niches` now work in TWO STAGES: a fixed must-visit list first (about 60% of the credits), then the agent's own choice (about 40%). Extra niches follow the same two stages. All 3 rounds. Rounds 2 and 3 are told which places earlier rounds searched.
- Must-visit list (owner confirmed): X, Facebook, Instagram, TikTok, YouTube, LinkedIn, Threads, Reddit, public Telegram and WhatsApp pages; Nairaland, Quora, Jiji, PropertyPro, Nigeria Property Centre, PrivateProperty, Jobberman, Vconnect, Google Maps, comment sections of Nigerian blogs such as Linda Ikeji and BellaNaija.
- `lib/engine/agent-open.ts`: `MUST_VISIT`, `listFirst(credits, extras)`, `earlierRounds(visited)`, `LIST_CHECKS`, `assemble(parts, skip, memory)`.
- `lib/engine/agent-followup.ts`: follow-up brief uses `listFirst` and `visited`.
- `deep-actions.ts`: `startAllNichesAction(skip, pressLeft, only, phase, visited)`.
- `deep.tsx`: collects sites opened and searches from the live feed, sends a short digest to the next round, writes a "Round N list check" line.
- Rule kept: nothing is excluded; Jobs rule unchanged (company job adverts stay "not a lead").
- NOT run: tests, `tsc`, Vercel build, live run (no network in the build container). Prompt length of each brief NOT measured; the list text adds about 893 characters. If a round fails with a length error, shorten `KINDS` or `GOOD_ALL`. No tests were added for the new functions.
- Unknown: the real wording of the `open` and `search` trace lines (`hostOf` and `LIST_CHECKS` guess).

## Main engine check (14 Dec 2026, about 09:36 UTC)
- New leads created today: 0. Newest lead 13 Dec 20:36 UTC. Leads per day: 11 Dec 32, 12 Dec 731, 13 Dec 425, 14 Dec 0. Total 1,188.
- The engine is PAUSED (`engine_control.paused`, "Paused by owner", 08:58 UTC today). Research started 08:58, 200 credits added twice at 09:19 and 09:20, `research_steps` 0: no round has run today.
- Already empty before the pause: 13 Dec runs after 20:36 read 0 and saved 0. X: "0 searches ready (0 winners, 0 trials)". Market Square sitemap: 1,025 addresses, 0 not saved yet, 0 recent enough. AI-suggested sites for Business services were invented domains, all dropped as not usable.
- Credits: today social 303; 13 Dec social 1,340, websites 321.
- Likely causes (not proven): Market Square used up for now; X query pool empty; the daily 5 new searches (076 part 2) live on branch `076-window-7days`, not on main; made-up site suggestions; engine paused.

## Next
1. Owner runs **All niches, Port Harcourt** after the Vercel build and sends screenshots: first log line, live feed, "Credits used", the "list check" lines, "Capped run check", the tally.
2. Next agent reads them: did the list check show most of the 19 places in rounds 1 and 2? did rounds 2 and 3 avoid repeating round 1? how much did stage 1 cost? Then tune.
3. Ask the owner whether to resume the main engine, and what to fix first (X pool, merging 076 part 2, the invented-site suggestions).
4. Daily scheduler (083) needs "go": pool 800 credits a day, 200 per job with rollover (ceiling 400), one job = one city with all niches, start with Port Harcourt, skip a city after several empty jobs, one job at a time, nothing saved without owner approval.
5. Open items: rename or keep the "Agent search" button; move the main research to the 7-day rule (needs "go"); category Other; **before launch, replace the Clerk secret key that is in the public repo.**

Older history (082 to 082n) is in LeadNest_Handoff71.md and `docs/features/`.
