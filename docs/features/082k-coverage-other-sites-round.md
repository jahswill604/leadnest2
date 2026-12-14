# 082k. Coverage of many platforms: an "every site except Facebook" round

> 082l (later): the "except Facebook" round was removed. See `082l-nothing-excluded.md`.

Owner: the agent searched only Facebook groups; it should search all websites and social platforms and miss no place where a good lead can be.

Chat tests with the app's own all-niches prompt on Firecrawl's agent (14 December 2026):
- With a COVERAGE checklist (X, Facebook, Instagram, TikTok, YouTube, LinkedIn, Reddit, Nairaland, Quora, Telegram and WhatsApp group pages, forums, classifieds such as Jiji and PropertyPro, comment sections, Google Maps) and "no single site should dominate": 25 requests, all 25 on Facebook. Wording alone did not spread the search.
- Same prompt with "Facebook is already covered, return nothing from facebook.com": 1 request, a dated X post (2026-12-08, a Port Harcourt apartment request). The agent's note said the other results were sellers or companies, older than the cutoff, outside Port Harcourt, or not customer requests. So non-Facebook public leads are few; Facebook group posts are where most public requests are.

Change:
- `lib/engine/agent-open.ts`: coverage checklist in the open brief; `goWide(budget, exclude?)`; new `buildOtherSitesBrief` (every niche, a given site left out, default Facebook; asks the agent to say which sites it tried if it finds nothing). `SKIP_CHARS` 3,300 (longest prompt about 9,054 of 10,000 characters).
- `deep-actions.ts`: `startAllNichesAction(skip, pressLeft, only, phase)`; phase `other` uses the other-sites brief.
- `deep.tsx`: all-niches press = round 1 open search on every niche, round 2 every niche on every site except Facebook, round 3 the niches with fewer than 2 results again. An all-niches press no longer stops early on an empty round.
- Tests: `agent-open.test.ts` (23 agent tests pass in a clone of the repo). NOT run: type check, Vercel build, live app run.
- Cost: up to 3 rounds of 800, within the 1,500 per press cap, so a third round may get fewer credits. Credits showed as 0 in the chat tests, so real cost per round is unknown.
