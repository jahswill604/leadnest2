# 022 Lead engine: parse, score, sitemap (chunks 24 and 25)
Date 2026-12-11. Commit: see `git log` for "chunk 24 and 25".

What was made: plain library code for the lead engine. No keys, no network, no AI. Nothing calls it yet.

Files added (all in `lib/engine/`):
- `types.ts`: shared types.
- `score.ts`: score 0 to 100 (section 8.3), age in whole days, label rules (section 8.2), `decide()` (store or reject: over 28 days dropped, cold needs score 50).
- `parse.ts`: reads one request page's text into fields; rejects job posts, non Port Harcourt, no or old date, no contact. "From X" gives `https://x.com/<handle>`; otherwise a written Nigerian phone is needed.
- `sitemap.ts`: read sitemap URLs, keep only new request URLs (diff against `leads.source_url`), cap 60 per run.
- `fingerprint.ts`: sha256 of the URL, first 32 hex.
- `engine.test.ts`: 13 tests. Run: `npx tsx --test lib/engine/engine.test.ts` (tsx is not a project dependency yet). Result when pushed: 13 pass, strict `tsc` clean.

Decisions and why:
- Label rule read as: older than 14 days or score below 45 is cold; up to 7 days with score 50 or more is hot; everything else warm.
- Cold quality line is 50 (feature 021), not 30. Owner still to confirm.
- Action, urgency and "specific" are keyword and word-count checks (tunable constants in `score.ts`), so no AI cost per lead.

UNVERIFIED ASSUMPTIONS (check with a real page in chunk 26):
- Request page text has labelled lines CATEGORY, LOCATION, POSTED, BUDGET, and a Title or heading. Built from the feature 018 description, not from a saved real page.
- Request URLs contain `/request/` or `/requests/` (`REQUEST_PATH` in `sitemap.ts`).
- Niche mapping (category to the app's niches) is NOT built yet; needed before saving.

Owner must do: nothing new. Keys are needed from chunk 26.

Next: chunk 26 (niche mapping, save with service role, log `scrape_runs`), needs `SUPABASE_SERVICE_ROLE_KEY` and `FIRECRAWL_API_KEY` in Vercel.
