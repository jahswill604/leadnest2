# 032 Query generator (10,000+ short queries per niche)
Date 2026-12-11, commit `238e159`.

What was made: the search query list grew from 102 to 96,000 for X (social), and the same generator can make 96,000 more for public web search. Each niche gets 12,000 queries per search kind (limit `PER_NICHE_CAP`). Every query is 3 to 8 words, unique, and follows the method in note 030 (short, intent phrase plus item plus area, local words such as abeg and who get).

Files added: `lib/engine/query-items.ts` (about 40 to 45 real words per niche, intent phrases, tails), `query-places.ts` (Port Harcourt with 44 areas; `ACTIVE_PLACES`), `query-gen.ts` (the generator, `plan('social' | 'web')`), `query-gen.test.ts` (5 tests), `seed.ts` (adds planned queries to `sources` 1,000 per slice).
Changed: `queries.ts` (first the old 102 queries, then the generated list), `social-run.ts` (calls `seedMoreQueries` instead of upserting the whole plan every slice).

How it works: tier 1 and 2 are city wide (`Port Harcourt please I need apartment`), then area tiers are mixed (`looking for plumber in Woji`, `Rumuokoro abeg who get wig`). Order is fixed and spread out, no random numbers, no huge arrays. Niches take turns so all niches move forward together. The first 102 queries stay first so rows already in `sources` keep their counts.

Adding a state or city: add one entry to `PLACES` in `query-places.ts` (city, state, areas), add its name to `ACTIVE_PLACES`, push. Queries for the new place are appended at the end of the plan, so nothing already seeded moves. Add more words to `query-items.ts` to grow a niche.

Seeding: `seed.ts` keeps its position in one `sources` row (`url = x:seed:cursor`, `kind = cursor`, `leads_found` = position). Each slice adds the next 1,000 queries; rows that exist are kept. To reseed after editing the lists, set that row's `leads_found` to 0. The cursor row is not a query; ignore it when counting sources.

Checked: `tsc --strict` clean on the four query files; 5 new tests pass (at least 10,000 per niche for social and web, all 3 to 8 words, all unique, stable order, a new place works, no word shared by two niches). `seed.ts` and `social-run.ts` were not type-checked or run live (they import the app alias and Supabase).

Honest numbers (read before running): the cost of one X search is NOT verified. Firecrawl's billing page (docs.firecrawl.dev/billing, checked 2026-12-11) prices an x.com post or profile lookup at 5 credits; a third-party article said 30; the Alexandria search call may differ; the first live run shows the truth in `scrape_jobs.credits_used`. At 5 credits, 96,000 queries would be 480,000 credits for one full pass. The engine runs 8 queries per slice, so about 384 a day at one slice every 30 minutes: one full pass would take months. Productive queries run first, so the best ones are searched every day.

Firecrawl credits (checked against docs.firecrawl.dev/billing, 2026-12-11): the free plan gives 1,000 credits per MONTH (reset at the start of each monthly cycle, no rollover), 10 requests per minute on scrape, map and search, and no pay-as-you-go. At zero, requests return HTTP 402 until the reset. The owner first said the limit resets every 12 hours; this does not match the docs, so NO 12-hour rule is coded or planned. A limit that clears after 12 hours is likely a rate limit or a per-key spend limit (dashboard, API keys). The owner's plan is not known yet. Today three failed searches in a row pause the engine and alert the owner on `/admin`.

Not done: web queries are generated but no handler uses them yet (needs the websites batch). `lead.ts` `AREAS` still has 15 areas; the generator has 44. Unused areas never make a bad query, but the lead's `area` is only filled from the 15.

Owner must do: tell the AI which Firecrawl plan he is on. Optional: send more words you want in a niche.
Next: chunk 27 (cron, with HTTP 402 aware pause and a monthly credit budget), then source discovery and website batches that use `plan('web')`.
