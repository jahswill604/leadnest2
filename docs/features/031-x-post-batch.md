# 031 X post batch (social handler, first source)
Date 2026-12-11.

What was made: the `social` batch now runs for X. `lib/engine/firecrawl.ts` `searchXPosts` calls Firecrawl Alexandria `x-com/posts/search` over REST (`POST /v2/scrape` with an `alexandria` body, taken from Firecrawl's docs) and `findPosts` reads the posts wherever the response nests them. `lib/engine/social.ts` `parseXPost` turns a post into a lead or a rejection reason: reposts, job posts, agent or brand adverts, not Port Harcourt, no or old date, no clear request. Contact is the poster's profile link (rule 8.9). `lib/engine/queries.ts` holds 102 short queries (Port Harcourt + 3 intent phrases + niche words for the 8 app niches). `lib/engine/social-run.ts` `runXSlice` runs the 8 queries that are due: productive ones first, each query once per about 20 hours, stored as rows in `sources` (`x:query:<text>`, `platform` x, `kind` query, `leads_found`, `last_checked_at`). `queue.ts` seeds and runs a social job and a websites job together. `ParsedLead.platform` lets a lead's `source` be `x.com`.

Checks run (sandbox with network): `tsc --noEmit` clean; 23 tests pass (20 old, 3 new, one uses the real X post from the 2026-12-11 probe). `next build` could not run here (Google Fonts blocked), Vercel builds it. Not run live.

Decisions and why:
- X first because it is the only source with verified dates (note 030).
- Alarm for an X slice is 300 credits, error streak 3. Docs say 30 credits per call, the Firecrawl tool showed 3. The code reads `creditsCost` from the response and assumes 30 if absent. The first live run shows the real number in `scrape_jobs.credits_used`.
- Queries are stored in `sources`, so the list grows and ranks itself by leads found (rule 9).
- Replies that read as a clear request are kept, because comments count (rule 9). Replies from agents are caught by the advert filter.

Known limits: one cron call runs 8 queries, so a full cycle of 102 queries needs about 13 calls. With a daily cron that is 13 days. Chunk 27 should call the route more often (hourly or every 30 minutes). Search returns about half empty answers. The REST response shape is read defensively but not seen live.

Owner must do: nothing new. First live run: open `/admin` and check the job and its credits.

Next: Facebook excerpt parser, source discovery and website batches, per-job Restart, cron (27) and relabel (28).
