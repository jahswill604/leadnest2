# LeadNest HANDOFF 122 (15 December 2026): job search, chunk 2 of 5 (admin page)

Read Handoff 121 first (owner's requirements and rules), then this.

## Done (on `main`, built first on branch `114-job-search-admin`)
- New page `/admin/jobs` ("Job search" in the admin menu): niche (optional), country (default Nigeria), state, city, remote, "Search for job listing", Stop.
- `lib/jobs/niches.ts`: 27 niches and form rules. Blank niche = all; filled = that one only.
- A search writes one `job_runs` row and one `job_run_niches` row per niche.
- Live activity on the page, refreshed every 1.5 seconds, using the lead search's cards. Job lines use `engine_log.source = 'jobs'` and are kept out of the Engine page.

## Checked
- 2 tests in `niches.test.ts` passed with Node (import given a `.ts` ending for that run).
- Vercel preview build of the branch READY. Full test suite and a separate `tsc` run: not run. Page not opened or tested on a phone.

## Not done
- NOTHING SEARCHES YET. A run stays `queued` until Stop.

## How to merge
- Push to `main`. The pull request form in chat needs the owner to tap Submit, so it was not used here.

## Progress
1 database: done. 2 admin page: built. 3 search and screening: next. 4 phone lookup: not started. 5 jobs page for users: not started.

## Next (chunk 3)
- A server runner that takes queued niches in small batches, on the existing minute timer, with the Firecrawl key pool and Groq.
- Card format required by `lib/engine/log-groups.ts`: `Search: searching <niche> jobs`, then `Search: SAVED ...`, `Search: UNCLEAR, waiting for you ...` or `Search: skipped ...`, ending `Search: result: <summary>`.
- Run one niche's card at a time: the grouping cannot interleave parallel cards.
- Rules: posted within 14 days, still accepting applications, location matches, real named employer. Deeper search when one niche is chosen. Set a credit cap per run.
- Also add a daily check that closes dead listings.
