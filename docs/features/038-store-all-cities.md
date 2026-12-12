# 038 Store all cities, free dead-page check, city feed
2026-12-12, commits `dfa6c52`, `58331d9`, then the 038 commits on main.

What was made: Market Square pages from every city are stored with their real city (`parse.ts` `cityName`, `lead.ts`). The feed (`app/dashboard/page.tsx`) shows only the user's city (`profiles.city`, default Port Harcourt). The runner checks each page with one gentle plain HEAD request first; 404 or 410 is saved as rejected for free (`runner.ts`). A Firecrawl 404 or 410 is also a rejection, not a failure toward the 5-failure pause. The temporary other-city URL block in `sitemap.ts` was removed.

Rules unchanged: posted date decides age; posts over 28 days old are rejected, and pg_cron deletes rows by `posted_at` at 28 days. Neighborhood matching is Port Harcourt only; other cities store the city name as the area. X search stays Port Harcourt only (credits).

Why: owner wants a new state to be full on day one. Market Square has about 113 live requests, so a sweep is cheap.

Owner must do: wait for the Vercel build, Resume on `/admin`, Run research now.
Next: check the credit counter on `/admin` (it counts only successful scrapes), then the items in section 11 of the handoff.
Not run through `tsc` or `next build`.
