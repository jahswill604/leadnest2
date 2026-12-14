# 090. Web search: 10 results per search, hidden Google links resolved

Owner approved on 2026-12-14. The live log showed 390 of about 455 results were hidden Google links (`google.com/goto?url=CAES...`) that the engine skipped unseen, and a search of 30 results cost 6 credits.
- `catchall-redirect.ts`: follows a hidden link (redirect answer's Location header, 4 second limit, all at the same time) and uses the real address. A link that cannot be followed stays hidden and is skipped as before. The live log says "N of M hidden links resolved" and why the rest failed.
- `catchall-run.ts`: `limit` is now 10 (`SEARCH_LIMIT`), 3 times cheaper per search.
- Not known: whether Google's link really answers with a redirect to the post address (the log line will show it). If it does not, read an address field from the raw Firecrawl result instead.
- NOT run: `tsc --noEmit`, the Vercel build, a live search.
