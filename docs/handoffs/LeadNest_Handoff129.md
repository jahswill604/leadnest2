# LeadNest HANDOFF 129 (16 December 2026): feature 116b, manual search filters

Read after Handoff 128 (116a: pilot roles; branch `116a-pilot-roles`), 127, 126, 125. `HANDOFF.md` still points to Handoff 112: use this file.

## Owner decisions this turn
- MANUAL search (the form on `/admin/jobs`): owner types a niche, only that niche is searched, with the same rules. Owner also wants filters: job LEVEL (senior, junior, any) and job TYPE (full-time, part-time, contract, internship, any).
- AUTOMATIC search: one button, no typing, runs the whole pilot (Port Harcourt, 19 roles, junior rule for the tech roles). Owner confirmed this. NOT built yet (116c).
- Level rule is "just junior role", no years limit.

## Built (branch `116b-manual-filters`, stacked on `116a-pilot-roles`)
- Form fields Job level and Job type; filters in `lib/jobs/filters.ts`; runner applies them; migration file. See `docs/features/116b-manual-filters.md`.

## Checked
- `npm test`: 321 tests pass (5 new). `npx tsc --noEmit`: no errors.
- NOT run: the migration (NOT applied), the Next build (it fails in the sandbox only because Google Fonts cannot be reached), any live search, any live Groq call.
- IMPORTANT: do NOT merge before the migration is applied. The app inserts `level` and `job_type` into `job_runs`; without the columns the Search button fails.

## Order to go live
1. Owner agrees: apply migration `20261217020000_job_filters.sql` to Supabase `ppnarptiwftdgkwstklt`, then check the columns exist.
2. Merge 116a, then 116b. Vercel deploys.
3. Owner tests: Niche "Data entry", State Rivers, City Port Harcourt, Level Junior, Type Full-time. Read the live activity: skipped lines should name the reason.

## Known failures still open (chunk A, not fixed)
"Groq is busy" with endless retry; wasted Firecrawl credits; "Could not refresh" on the live feed. A real run can still hit these.

## Next
1. 116c: the automatic pilot button (19 roles, Port Harcourt, `keepForRole`, `pilotQueries`).
2. Chunk A fixes.
3. Date, dedupe, scam rules; employer phone lookup; pilot check.
Open owner questions: Firecrawl credit limit (daily or monthly); show jobs with no phone (proposed yes).
