# 072 Keep doubtful posts in Unclear (2026-12-13)

Owner asked: a Market Square or X post that the rules do not clearly accept must not be thrown away; it goes to the Unclear list.

## Found
- Market Square lists 1,015 requests; 1,023 pages were kept in `market_listings`. 326 of them had no row in `leads` (the rules returned null: older than 24 hours, job post, no contact), so they vanished. 241 were job ads.
- The post the owner saw (corps member, Akure) WAS in `leads`, flagged unclear.
- X: 8 posts from a live check (6 to 13 Dec) were all handled (2 listed as unclear/clear, 6 adverts correctly rejected). A full 28 day check was not possible: Firecrawl credits ran out during the check.
- X rejections stored as url + reason only (no text): 98 "no clear request", 19 "no clear first-person request", 13 too long, 5 picture-only. They cannot be recovered.

## Built
- Data: 312 dropped Market Square pages posted in the last 28 days were added to `leads` as `unclear` with a reason (pages older than 28 days skipped).
- `lib/engine/held.ts`: `heldFromMarketPage`, `heldFromXPost`, `reconcileMarketSquare`.
- `runner.ts`: a page the rules drop is kept as Unclear; each slice first adds any saved page missing from `leads` (no credits).
- `social-run.ts`: X posts rejected for doubt are kept as Unclear. Reposts, bots, job posts, adverts, sellers, not Port Harcourt and no profile are still rejected.

## Not run
No build or live run yet; check the Vercel build and the next Market Square and X rounds in Activity.
