# 030 Search method improved from the owner's generate-leads skill (no code yet)
Date 2026-12-11.

The owner uploaded `Master_lead_improved (generate-leads).skill` (a real working session in Port Harcourt). Owner rule: the skill only IMPROVES how we search. Nothing already decided in HANDOFF section 8 changes.

## Kept as the owner already has it (skill differences are ignored)
- All niches, not only real estate. 28 day window (skill says 27). Freshness decides hot, warm, cold and the score formula in rule 8.3 (skill uses HOT 80+). Contact rule 8.6 and 8.9. No intake questions: the engine runs on a schedule.

## Adopted to improve the engine's search
1. **X works with dates.** Alexandria `x-com/posts/search` (3 credits a call, max 10 records, `from_date`, `to_date` as YYYY-MM-DD UTC) returns `id, username, url, text, created_at, public_metrics`. Probe on 2026-12-11 with query `Port Harcourt please I need apartment`, window 2026-11-13 to 2026-12-11, returned one real lead: a person asking for a 1 bedroom near Woji, posted 2026-12-08, with username and exact `created_at`. Contact is `https://x.com/<username>` (profile rule). The capability returns an empty list about half the time, so many short queries are needed. Not yet verified: how to call it from the engine over Firecrawl's REST API (the probe used the Firecrawl job tool). Check the Firecrawl docs for the Alexandria call first.
2. **Short queries.** 3 to 8 words plus at most one operator and one OR group. Long OR chains return nothing (this is why the first probe failed). Never repeat an identical query; if one returns 0, simplify it. Log every executed query and its result count.
3. **Query plan by pairs:** intent phrase x area x niche word, plus local slang (abeg, who get, agents in the house, pls I need, whatsapp me). Areas come from `AREAS` in `lead.ts`. Use `tbs: qdr:m` on every web search, then still check the exact date.
4. **Facebook:** post pages cannot be scraped, do not retry. Public search excerpts can show the request text, poster, a phone number and a relative age such as `2h ago`. Accept only when the excerpt shows all four, label the date as from an excerpt, and flag a post whose ID is much lower than a known older one. This needs a small parser change (relative age to a date); decide it when building.
5. **Instagram and TikTok:** expect brand and agent content. Try, report an honest zero. Public comments only when visible.
6. **Websites:** build a source map of 10 to 30 public sites per niche. Keep a site only if public, active, dated, has demand posts, and sometimes shows a contact. Search with `site:<domain>` plus a short phrase, then scrape the newest wanted or request pages back to the cutoff. Starting points: Nairaland, Reddit, Quora, public `t.me/s/<channel>` previews, community boards, blogs with public comments. Classified sites (Jiji, PropertyPro, Nigeria Property Centre) are mostly supply, check only their wanted sections. Record each site in `sources` (`kind`, `platform`, `niche`, `leads_found`, `last_checked_at`), with a login-gated or dead flag, so the report can say how many sites were searched and how many gave leads.
7. **Rejection rules:** reject agents posing as seekers ("my client needs..."). Accept a request made for a relative or friend and note it. Store a reason for every rejection.
8. **Honest counts:** queries run, posts checked, saved, rejected by reason, blocked sites. Never claim more than ran.

## Build order from here
(a) Verify the Alexandria call over REST. (b) `lib/engine/social.ts` parser for X posts plus the `social` handler in `queue.ts` (X first, since it is the one source with verified dates). (c) Facebook excerpt parser. (d) Source discovery and website batches. (e) Cron (27), relabel (28).
