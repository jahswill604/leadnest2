# 087. Groq writes new phrases for the one web search (2026-12-14)

Owner: there is ONE search for every platform, so Groq's new phrases must work for every platform, not only X.

- `ai-queries.ts`: the Groq instructions now say the phrases are typed on X, TikTok, Instagram, Facebook, Reddit, LinkedIn, Threads or a forum, and must not belong to one platform (no hashtags, no "RT", no "thread", no "DM me"). `generateQueries` takes an optional wait (default 30 s); the search uses 12 s.
- `catchall-gen-calc.ts` (new, tested): `phraseOf`, `topUpDue` (one top-up in 3 hours, none while 10 new phrases still wait for their first search), `newOpenerRows` (strict "phrase" "Port Harcourt" queries, first city spelling only, new phrases only, retired ones never again, at most 8).
- `catchall-topup.ts` (new): reads the search's own winners and retired phrases from `sources` (platform `catchall`), asks Groq for 8 phrases, saves them as `trial` with `origin = 'groq'`. Never throws. No `GROQ_API_KEY` means nothing happens. Logs a "Search: Groq wrote ..." line.
- `catchall-run.ts`: before a step picks phrases, if fewer are due than the step can search, it calls the top-up.
- `catchall-switch.ts`: the minute timer used to stop quietly when every phrase was used in the last 3 hours. It now tries the top-up first and goes on if new phrases were added.
- Trials follow the normal rules (3 searches, then retired if nothing found; one find makes a winner).
- NOT changed: the `-site:x.com -site:facebook.com -site:nairaland.com` part (`DAILY_PLATFORMS`). The search still leaves those three out. Decide after the live log.
- Tests: 213 pass (4 new). `tsc --noEmit` only the old `business.test.ts` error. NOT run: Vercel build, live Groq call, live search.
