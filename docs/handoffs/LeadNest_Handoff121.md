# LeadNest HANDOFF 121 (15 December 2026): job search, chunk 1 of 5 (database)

Read this, then HANDOFF.md (its "Owner and rules" section) and Handoff 120.

## Where the work is
- Repo `jahswill604/leadnest2`, merged into `main` from `113-job-listings-database`.

## Owner's standing instruction
- When a feature is built, add it and merge it at once without asking, then write the handoff.

## Done
- New migration `supabase/migrations/20261217000000_job_listings.sql`: tables `job_runs`, `job_run_niches`, `job_listings`, view `job_listings_public`.
- Database rules: a job cannot go live without a real named employer and a posting date; a phone number needs its source page; duplicates are blocked by `fingerprint`; the public view hides jobs older than 14 days.
- Server only: row level security on, no policy.
- Feature note `docs/features/113-job-listings-database.md`.

## Applied and checked
- Migration applied to Supabase `ppnarptiwftdgkwstklt` as `job_listings`.
- Rolled-back checks passed: a 15 day old job is hidden from the view; a live job with no employer is blocked; a phone without a source is blocked.
- No app code changed, so no app build or tests were run. HANDOFF.md was not updated.

## What the owner asked for
- Admin button "Search for job listing" that fills the job niches in the app.
- Optional niche field (e.g. data analyst): blank searches all niches; filled searches only that one, deeper. Location matters.
- Deep search with Firecrawl (agentic and normal search) across job boards, career pages, LinkedIn, Indeed and more: up to 100 boards first mentioned, later 500 to 10,000 sites.
- Niches run in batches or in parallel until thoroughly covered.
- Only jobs posted in the last 2 weeks and actively recruiting.
- Real employers only. A consultancy post counts only if the detail page names the real employer and that name is not a consultancy.
- Phone number from the listing, or searched online for the company.
- Show listing link, description, responsibilities, requirements and other details.
- Same live activity streaming as the lead search (`app/admin/live-log.tsx`, `lib/engine/log-groups.ts`).
- A detailed handoff after every small feature.

## Plan and progress
1. Database: DONE, applied and merged.
2. Admin button, niche and location fields, run queue, live activity: not started. Read `live-log.tsx`, `lib/engine/log-groups.ts`, `control-actions.ts`. Cards there are built from log line wording, so check `log-groups.ts` first.
3. Search, job page checks, employer screening: not started. Use the existing Firecrawl key pool and Groq. Keep a job only if the date is verifiable and it still accepts applications.
4. Phone lookup on official company sites and business listings: not started. Never guess a number. No phone means show the apply link.
5. Job listings page in the app: not started. Read only from `job_listings_public`.

## Also needed
- A daily check that closes dead or filled listings (with chunk 3).
- A credit cap per job run; the Firecrawl keys are shared with the lead search.
- LinkedIn and Indeed restrict scraping: use licensed access or the employer's own career page.

## Next
Build chunk 2.

## Warning
Handoff 120 says to roll the Clerk secret key and remove it from `.env.production` (public repo).
