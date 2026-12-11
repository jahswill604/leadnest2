# 029 Social search check (no code)
Date 2026-12-11.

What was done: two Firecrawl searches (2 credits each, `tbs` past month, web source) to see what a social batch could read. No code changed.

Findings:
- Query `site:x.com "Port Harcourt" "looking for"` returned an X profile page, and two `google.com/goto?url=` redirect links with excerpts. No individual post pages, no post dates, mostly off-topic (news, opinions).
- Query with `inurl:status` returned only profile pages (`/with_replies`) and one redirect link.
- Results are excerpts only. Excerpts carry no post date and no clear poster for a single post. The engine rejects posts with no date (rule 8.2) and needs a poster profile link (rule 8.6), so search results from X cannot be turned into leads as they are.
- Not tested: Facebook, Instagram, TikTok, Reddit, Nairaland. Expect the same limit for Facebook, Instagram and TikTok (login walls, no post-level search).

Decision needed from the owner: build the social batch first for public sources that can be read with dates (Reddit, Nairaland and similar public forums), and keep X, Facebook, Instagram and TikTok for the connector or a Share to LeadNest button (Phase 8).

Next: after the owner answers, build `lib/engine/social.ts` (parser) and the `social` handler in `queue.ts`.
