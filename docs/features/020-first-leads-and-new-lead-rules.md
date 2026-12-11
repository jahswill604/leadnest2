# 020 First leads loaded and new lead rules
Date 2026-12-11. Data loaded with the Supabase tool into project `ppnarptiwftdgkwstklt`. Code and copy: commits `b63dca1`, `4e4f89f`.

What was made: the first 35 real leads were found by Firecrawl (agent runs), scored by hand with the owner's new rules, and inserted into `public.leads`. Result: 14 hot, 7 warm, 14 cold (cold stored but hidden). Sources: Market Square Africa requests marked 'From X', public X posts, one public Facebook group post. Files the owner has in the chat: `leads_marketsquare_ph_2026-12-11`, `leads_social_ph_2026-12-11`, `leads_social_batch2_ph_2026-12-11` (csv or json).

Honest counts: Market Square 31 request pages checked, 5 job posts rejected, 1 Nairaland post rejected (no phone), 2 health related posts held back on purpose (a PrEP request and a kidney stone hospital request), 23 loaded. Social search 1: 230 pages checked, 10 found, 2 duplicates and 1 not a buying request dropped, 7 loaded. Social search 2: 14 candidate pages checked, 7 found, 2 not buying requests dropped, 5 loaded. Public website search: stopped at its credit limit, 4 pages and 3 sites checked, 0 leads (none had a poster written phone number). Facebook, Instagram, TikTok, Reddit, Threads, LinkedIn: no post passed every rule; most hide comments and reels behind a login and the AI does not bypass that.

NEW OWNER RULES (2026-12-11, this chat). They replace the older temperature rule (HOT 80 to 100, WARM 50 to 79):
- Score by intent and freshness. Age up to 7 days: hot (if score is 50 or more, else warm). 8 to 14 days: warm (if score is 45 or more, else cold). Over 14 days: cold. Cold is stored but never shown. Leads are deleted at 28 days.
- Score 0 to 100: clear action 30 (10 if vague), urgency 20, specific item or area 15 (5 if vague), budget stated 10, contact 5 for a profile link or 15 for a phone number, freshness 20 (0 to 3 days), 15 (4 to 7), 8 (8 to 14), 0 (older). Capped at 100.
- Contact rule unchanged: social posts use the poster's profile link and any phone written in the post; public websites only count with a direct phone number written by the poster, otherwise do not list.
- 'Look at all social media, comments, reels, X and over 1,000 public websites' was the owner's brief. Public pages only; no logins or bypassing, so volume is lower than 1,000 sites.

Niche mapping used (onboarding names): fashion items, shoes, caps, parfum, wigs -> Fashion; phones, tablets, keyboards, fans, repair -> Phones and electronics; apartments and house agents -> Real estate; videographers -> Events; lunch and bread -> Food and catering; bus and logistics -> Business services; anything else (massage, dog, photocards, gold, parasol, unknown item) -> `Other`. A lead with niche `Other` matches no onboarding niche, so nobody sees it yet (5 hot or warm leads are in that state).

Decisions and why: held back two health posts because they reveal personal health information; the lunch lead's two phone numbers were not stored because they were read from the poster's profile text and were not verified (profile link only); `on conflict do nothing` on `source_url` and `fingerprint` (sha256 of the URL, first 32 hex) so reruns cannot duplicate; found that all earlier rows already existed, so scores were re-applied with an UPDATE.

Owner must do: decide whether to add niches for the `Other` leads (for example Beauty and wellness, Pets, Gifts) and whether the two held health posts may be added.

Next: chunk 24 as code (sitemap diff, fetch only new Port Harcourt pages in the last 28 days), chunk 25 scoring in code using the rules above, chunk 26 save with the service role key, chunk 27 daily cron, chunk 28 delete leads older than 28 days.
