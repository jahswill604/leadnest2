# Feature 019: Lead feed and first leads

Date: 2026-12-11

## Built
- `app/dashboard/page.tsx`: the lead feed. Reads `leads` through the signed-in user's Clerk token. Shows only leads whose `niche` matches the user's saved niches (case and punctuation ignored). Honors chosen neighborhoods (a lead for the whole city always shows) and the "hot only" setting. Filter chips: All, Hot, Warm.
- `components/lead-feed.css`: `lf-*` classes.
- `lib/site.ts`: score and temperature copy updated to the rules below.

## Lead rules (owner, 2026-12-11)
- Age up to 7 days: hot (if score is 50 or more, else warm).
- Age 8 to 14 days: warm (if score is 45 or more, else cold).
- Over 14 days: cold. Cold is stored but hidden by RLS.
- Deleted when 28 days old.
- Score 0 to 100: clear action 30, urgency 20, specific item or area 15, budget 10, contact 5 (profile) or 15 (phone), freshness 20 / 15 / 8 / 0.

## Data loaded (project ppnarptiwftdgkwstklt)
35 leads: 14 hot, 7 warm, 14 cold. Sources: Market Square (X), public X posts, one public Facebook group post. Two health related posts were held back on purpose. Files: `leads_*_ph_2026-12-11.json` in the owner's chat downloads.

## Niche note
Leads with niche `Other` match no onboarding niche, so nobody sees them yet. Decide whether to add niches (Beauty and wellness, Pets, Gifts) or leave them out.

## Not done
- Chunk 24 (auto Market Square reader), chunks 25 to 28 (scoring, save and daily cron), chunk 31 (alerts).
- Public website sweep found no poster with a direct phone number.
