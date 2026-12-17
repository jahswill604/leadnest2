# 136: public lead preview on the home page

Branch `feature/public-lead-preview`. NOT merged. No database change. No auth, billing or env change.

## What it does
- Home page shows up to 3 real leads to visitors, then how it works, score and freshness, privacy, questions, sign-up.
- The invented "Example lead" card is removed.
- `GET /api/public-preview` returns the same cards.

## Rules
`lib/public-preview.ts`: intent_status clear, last 28 days, cold needs 50+, niche listed by the owner, city open. Newest first, different niches when possible.
Card fields: headline (fixed list), niche, place, postedAt, temperature, score, summary. No contact, name, link, post words or id.
`lib/public-preview-data.ts`: server only, service key, 5 minute cache.

## Needs before the preview shows cards
`SUPABASE_SERVICE_ROLE_KEY` is set for Production only on Vercel. Add it to Preview. That gives preview builds full access to the live database.

## Not done
- No per-visitor rate limiter (none exists). The 5 minute cache limits database reads.
- Unlock does not remember which card was tapped: ids are not public, and onboarding comes first.
- No "Verified" label: the system does not verify the person.
