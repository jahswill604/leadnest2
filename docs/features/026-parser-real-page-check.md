# 026 Parser checked against real Market Square pages
Date 2026-12-11.

What was made: scraped the Market Square home page (links only) and two real request pages with Firecrawl (1 credit each), compared them with what `parse.ts` assumed, and fixed the parser.

What the real pages look like:
- Request URL: `https://marketsquare.africa/requests/x-<tweetId>/<slug>`. This matches `REQUEST_PATH` in `sitemap.ts` (`/requests?/`). The slug is cut at about 70 characters.
- Page text (markdown, main content only):
  - `Fashion & beauty · Lagos` (category and city, before the heading)
  - `# <title>`
  - `LOCATION **Lagos**` and `POSTED **2026-12-10T18:08:00.000Z**` (label and bold value, no colon)
  - `[View original post on X →](https://x.com/<handle>/status/<id>)`
  - No CATEGORY label, no description text and no BUDGET on these two pages.
- Hiring posts carry the category `HR & recruitment`, which the job filter already catches.
- The home page lists the 12 newest requests; none of them was Port Harcourt (Lagos, Abuja, Ibadan, Ilorin, Uyo). The site is nationwide, so most pages will be rejected.

Bugs found and fixed in `parse.ts`:
1. `LOCATION **x**` (no colon) was not read, so every real page would have been rejected. `field()` now accepts a bold value.
2. The category was never found (no CATEGORY label), so job posts would not have been rejected by category. It is now read from the `Category · City` line, which also gives the city.

Tests: `lib/engine/parse.real.test.ts` (3 tests built from the real layout; the Port Harcourt versions are the real pages with the city changed). With the existing `lead.test.ts` these 7 pass on Node 22 against a copy of the logic with the real niche map and a copy of `score.ts` that I retyped, not the repo file. `engine.test.ts` was not re-run. `tsc` and `next build` not run.

Still unverified:
- BUDGET format on a real page (the parser accepts `BUDGET: x` and `BUDGET **x**`).
- Whether a Port Harcourt page writes the city as `Port Harcourt` (assumed).
- Whether the sitemap carries `lastmod` (note 023 said so; the current `sitemap.ts` does not use it). The sitemap itself was not fetched: about 953 URLs is too large for chat.
- Firecrawl served cached copies (`cachedAt` earlier the same day). Use a small `maxAge` in chunk 26.

Correction to note 025: `engine.test.mjs` was deleted (commit `14469ab`); the earlier approval arrived late.

Owner must do: nothing new.

Next: chunk 26. Idea to save credits: most pages are not Port Harcourt, so skip sitemap URLs whose slug names another city (for example `-in-lagos`) before scraping. Slugs without a city still get scraped.
