# LeadNest HANDOFF 132 (16 December 2026): chunk A fixes, part 2 (kept pages)

Read after Handoff 131, 130, 129. Handoff 131 has the project in short, the owner decisions and the "How to work the same way" rules (best practice first, mention every piece of information, push to the same repo, handoff with a downloadable copy, manage token credit). All of it still applies. For design, layout and look read `docs/DESIGN_SYSTEM.md`, `docs/PROJECT_HISTORY.md`, `docs/BUILD_PLAN.md`, `docs/WORKFLOW.md`.

## Why this was built
The owner's live test showed the old behaviour: 37 pages found, then "Groq is busy, this niche will be tried again". Every retry started the whole niche again: all Firecrawl searches and page reads were paid for again, with no limit.

## What was done
Branch `chunk-a-fixes` (on top of Handoff 131's work).
- Migration `niche_links`: `alter table public.job_run_niches add column if not exists links jsonb;`. APPLIED to Supabase `ppnarptiwftdgkwstklt` (version `20261216092513`). File: `supabase/migrations/20261216092513_niche_links.sql` (same version number as the database, safe to apply twice).
- `lib/jobs/run.ts`:
  - Before each page is read, the pages still to read (that one included) are saved in `job_run_niches.links`.
  - When a niche is claimed again after "Groq is busy", it reads `links` and skips the Firecrawl searches. The activity line says "N pages kept from the last try, no new search".
  - `links` is cleared when the niche ends as done or failed, and kept when it goes back to queued.
  - The 3-round limit and the in-place Groq retry from Handoff 131 are unchanged.
  - The "most pages per step" cap (5, or 10 when one niche is chosen) starts again on each retry round. Small effect, noted on purpose.

## Checked
- Migration applied and the column was created (`success: true`).
- NOT run: `npm test`, `npx tsc --noEmit`, the Next build, any live search, any live Groq call. The code was written without a local copy of the repo.
- FIRST THING for the next worker: check out `chunk-a-fixes`, run `npm test` and `npx tsc --noEmit`. Look at: the cast of `next.data.links` in `run.ts`, and `JobActivity` in `panel.tsx`.

## Owner steps now
1. Press Stop on the old search (it still runs the old code).
2. Merge 116a, then 116b, then `chunk-a-fixes` (after the tests and type check pass). Wait for the Vercel deploy.
3. Run the test search again: Niche "Data entry operator" (or "Data jobs"), State Rivers, City Port Harcourt, Level Junior, Type Full-time. Watch the live activity: no "Could not refresh"; if Groq is busy you should see "round 1 of 3" and then "N pages kept from the last try, no new search".

## Still open in chunk A
- Skipped pages are not remembered, so a later search opens them again and spends credits. Needs a small table or a status on `job_listings`, and the owner's yes first.
- Send less page text to Groq (now 9000 characters per page).
- Housekeeping: rename `supabase/migrations/20261217020000_job_filters.sql` to `20261216080234_job_filters.sql` so it matches the database.

## Next
1. Finish chunk A.
2. 116c: the automatic pilot button (19 roles, Port Harcourt, `keepForRole`, `pilotQueries`).
3. Date, dedupe and scam rules; employer phone lookup; pilot check.
Open owner questions: Firecrawl credit limit (daily or monthly); show jobs with no phone (proposed yes).

## Token credit
Read only the files you need, edit in small steps, do not re-read what you just wrote, do not repeat searches, and never start a live search that spends Firecrawl or Groq credits without the owner saying so.
