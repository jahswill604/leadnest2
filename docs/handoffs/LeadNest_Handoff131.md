# LeadNest HANDOFF 131 (16 December 2026): chunk A fixes, part 1

Read after Handoff 130, 129, 128, 127, 126, 125. `HANDOFF.md` may still point to Handoff 112: use the newest file in `docs/handoffs/`.
For the full project idea, design, layout and look, read `docs/PROJECT_HISTORY.md`, `docs/BUILD_PLAN.md`, `docs/DESIGN_SYSTEM.md` and `docs/WORKFLOW.md`.

## The project in short
LeadNest is a lead and job alert web app: Next.js, Clerk sign-in, Supabase database (project `ppnarptiwftdgkwstklt`), Vercel hosting, repo `jahswill604/leadnest2`. The owner (Clyde, Nigeria) uses an iPhone only, so every screen must work on a phone and nothing can need a computer. The current work is the job listings search on `/admin/jobs` (owner only). Jobs are saved but users cannot see them yet.

## Owner decisions (still in force)
- MANUAL search: owner picks a niche or role, a place, a job level (senior, junior, any) and a job type; only that niche is searched. All fields are dropdowns.
- AUTOMATIC search: one button, no choices, runs the whole pilot (Port Harcourt, 19 roles, junior rule for tech roles). NOT built yet (116c).
- Level rule is "just junior role", no years limit.

## What was done this turn
Branch `chunk-a-fixes`, made from `116b-manual-filters` (which sits on `116a-pilot-roles`).

1. Live feed no longer says "Could not refresh" while a search runs.
   - Cause: the feed refresh was a Next.js server action. Server actions from one page run one after another, so a long search step (up to 60 seconds) held every refresh back.
   - Fix: the feed is read with a normal request to a new route, `GET /admin/jobs/activity` (`app/admin/jobs/activity/route.ts`). It checks the owner with `isAdminId` and returns 404 to anyone else. The panel (`app/admin/jobs/panel.tsx`) calls it every 1.5 seconds and starts a new refresh only when the last one is finished.
   - The read itself moved to `lib/jobs/activity.ts` (`readJobActivity`, type `JobActivity`). `jobActivityAction` in `actions.ts` stays and calls the same function.
2. "Groq is busy" no longer loops for ever (`lib/jobs/run.ts`).
   - `ask()` now asks Groq again on the same page when it gets a 429: up to 2 more tries, waiting the `retry-after` time (at most 6 seconds, 3 seconds if none is given). The page that was already paid for is kept.
   - If Groq is still busy, the niche goes back in the queue with `error = 'busy:N'`. No new column was needed. After 3 busy rounds the niche is marked failed and the run moves on. The activity lines say "round N of 3".

## Checked
- NOT run: `npm test`, `npx tsc --noEmit`, the Next build, any live search, any live Groq call. These changes were written without a local copy of the repo.
- FIRST THING for the next worker: check out `chunk-a-fixes`, run `npm test` and `npx tsc --noEmit`, and fix anything they show before merging.
- Things to look at in particular: the type of `next.data.error` in `run.ts` (it is read with `String(...)`), and the `JobActivity` type used by `panel.tsx`.

## Order to go live
1. Merge 116a, then 116b (migration `job_filters` is already applied, version `20261216080234`; the repo file is named `20261217020000_job_filters.sql`, so rename it to match, it is safe to apply twice).
2. Check out `chunk-a-fixes`, run the tests and the type check, then merge it.
3. Owner test on `/admin/jobs`: Niche "Data entry operator", State Rivers, City Port Harcourt, Level Junior, Type Full-time. While it runs, the live activity should keep updating with no "Could not refresh". If Groq is busy, lines should say "round 1 of 3" and then stop after round 3.

## Still open in chunk A (not done)
- Save the found links first, so a retry does not repeat the Firecrawl searches (each retry still repeats every search query and spends credits).
- Pages that are skipped are not remembered, so a later search opens them again and spends credits. This needs a small table or a status on `job_listings`, so it needs a migration and the owner's agreement.
- Send less page text to Groq (now 9000 characters per page).

## Next
1. Finish chunk A (the three items above).
2. 116c: the automatic pilot button (19 roles, Port Harcourt, `keepForRole`, `pilotQueries`).
3. Date, dedupe and scam rules; employer phone lookup; pilot check.
Open owner questions: Firecrawl credit limit (daily or monthly); show jobs with no phone (proposed yes).

## How to work the same way
- Best practice first, and say why it is the best practice.
- Mention every little piece of information: any new syntax, file path or setting, and where it goes.
- Push every finished feature to GitHub right away, on the same repo (`jahswill604/leadnest2`), one branch per feature, stacked in order.
- After every feature, add a new handoff in `docs/handoffs/` and give the owner a downloadable copy in the chat (he cannot open GitHub files in the chat).
- Manage token credit: read only the files you need, change files in small edits, do not re-read what you just wrote, and do not repeat searches. Note this in every handoff.
- Never spend Firecrawl or Groq credits on a live run without the owner saying so.
- Phone only: no steps that need a computer.
