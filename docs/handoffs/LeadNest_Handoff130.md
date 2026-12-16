# LeadNest HANDOFF 130 (16 December 2026): features 116a, 116b, 116b2

Read after 129, 128, 127, 126, 125. `HANDOFF.md` may still point to Handoff 112; use this file.

## Done
- 116a: pilot roles (Port Harcourt, 19 roles) and the junior rule (no years limit). `lib/jobs/pilot-roles.ts`. NOT used by any screen yet.
- 116b: manual search filters (job level, job type). `lib/jobs/filters.ts`, `run.ts`.
- 116b2: every field on the manual search is a dropdown (`lib/jobs/places.ts`, `panel.tsx`).
- Migration `20261217020000_job_filters.sql` APPLIED to Supabase `ppnarptiwftdgkwstklt` and checked (see `docs/features/116b2-dropdowns.md`).

## Checked
- `npm test`: 323 pass. `npx tsc --noEmit`: no errors.
- NOT run: Next build (Google Fonts unreachable in the sandbox; Vercel builds on deploy), any live search, any live Groq call.

## Owner test after deploy
`/admin/jobs`: Niche or role "Data entry operator", State Rivers, City Port Harcourt, Level Junior, Type Full-time, Search. Watch the live activity.

## Known failures still open (chunk A)
"Groq is busy" (429) with endless retry and repeated Firecrawl searches; "Could not refresh" on the live feed. Fix next, before big runs.

## Next
1. Chunk A fixes (save links first, respect Groq retry-after, cap retries, send less text, separate refresh from the step).
2. 116c: the automatic pilot button (19 roles, Port Harcourt, `pilotQueries`, `keepForRole`).
3. Date, dedupe and scam rules; employer phone lookup; pilot check.
Open owner questions: Firecrawl credit limit (daily or monthly); show jobs with no phone (proposed yes).
