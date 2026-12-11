# 032 Query generator (10,000+ short queries per niche)
Date 2026-12-11, commit `238e159`.

What was made: the search query list grew from 102 to 96,000 for X (social), and the same generator can make 96,000 more for public web search. Each niche gets 12,000 queries per search kind (limit `PER_NICHE_CAP`). Every query is 3 to 8 words, unique, and follows the method in note 030 (short, intent phrase plus item plus area, local words such as abeg and who get).

Files added: `lib/engine/query-items.ts` (about 40 to 45 real words per niche, intent phrases, tails), `query-places.ts` (Port Harcourt with 44 areas; `ACTIVE_PLACES`), `query-gen.ts` (the generator, `plan('social' | 'web')`), `query-gen.test.ts` (5 tests), `seed.ts` (adds planned queries to `sources` 1,000 per slice).
Changed: `queries.ts` (first the old 102 queries, then the generated list), `social-run.ts` (calls `seedMoreQueries` instead of upserting the whole plan every slice).

How it works: tier 1 and 2 are city wide (`Port Harcourt please I need apartment`), then area tiers are mixed (`looking for plumber in Woji`, `Rumuokoro abeg who get wig`). Order is fixed and spread out, no random numbers, no huge arrays. Niches take turns so all niches move forward together. The first 102 queries stay first so rows already in `sources` keep their counts.

Adding a state or city: add one entry to `PLACES` in `query-places.ts` (city, state, areas), add its name to `ACTIVE_PLACES`, push. Queries for the new place are appended at the end of the plan, so nothing already seeded moves. Add more words to `query-items.ts` to grow a niche.

Seeding: `seed.ts` keeps its position in one `sources` row (`url = x:seed:cursor`, `kind = cursor`, `leads_found` = position). Each slice adds the next 1,000 queries; rows that exist are kept. To reseed after editing the lists, set that row's `leads_found` to 0. The cursor row is not a query; ignore it when counting sources.

Checked: `tsc --strict` clean on the four query files; 5 new tests pass (at least 10,000 per niche for social and web, all 3 to 8 words, all unique, stable order, a new place works, no word shared by two niches). `seed.ts` and `social-run.ts` were not type-checked or run live (they import the app alias and Supabase).

Honest numbers (read before running): X search is 3 credits a call by the tool, 30 by the docs (unverified). 96,000 queries x 3 = about 288,000 credits for one full pass (about 2.9 million at 30). The engine runs 8 queries per slice, so about 384 a day at one slice every 30 minutes: one full pass would take months. Productive queries run first, so the best ones are searched every day. Faster passes need more slices per hour or parallel searches (next step) and a Firecrawl plan that fits the credits.

Firecrawl limit (owner, 2026-12-11): the limit resets every 12 hours. If a slice hits the limit, run again after 12 hours; if it still shows the limit, wait 1 more hour and try again. Today three failed searches in a row pause the engine and alert the owner on `/admin`; auto-resume is not built yet.

Not done: web queries are generated but no handler uses them yet (needs the websites batch). `lead.ts` `AREAS` still has 15 areas; the generator has 44. Unused areas never make a bad query, but the lead's `area` is only filled from the 15.

Owner must do: nothing. Optional: send more words you want in a niche.
Next: chunk 27 (cron, with limit aware auto-resume), then source discovery and website batches that use `plan('web')`.
