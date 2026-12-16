# LeadNest HANDOFF 123 (15 December 2026): job search, chunk 3 of 5 (searching and screening)

Read Handoff 121 (owner's requirements) and 122 first.

## Done (on `main`, commit d1df93f, production build READY)
- `lib/jobs/run.ts`: one step = one niche. Firecrawl search, open pages, follow job links on list pages, Groq reads each page, save.
- `lib/jobs/judge.ts`: skips non-job pages, closed jobs, dates missing or older than 14 days, wrong location, consultancies. Unconfirmed employer or unclear location = `review`. The date words and employer name must really be on the page.
- `app/admin/jobs/Driver.tsx` + `step-action.ts`: the open admin page drives the search.
- Migration `job_run_niches_claimed_at` applied to Supabase.
- LinkedIn and Indeed pages are not opened (scraping restrictions).

## Checked
- 4 tests in `judge.test.ts` passed with Node (import given a `.ts` ending). Vercel production build READY.
- NO real search has been checked. Full test suite not run.

## Limits
- Runs only while `/admin/jobs` is open (the minute timer only calls during lead research).
- Shallow: per niche 2 searches (3 with remote) and up to 5 pages; a chosen niche 5 to 6 searches and up to 10 pages; fewer if time runs out. Far from 500 to 10,000 sites.
- Uses the lead search's Firecrawl keys and counts toward its daily credit figures. No separate cap.
- Consultancy check is the AI's reading of the page; the company is not yet verified online.
- No screen yet to approve `review` jobs.

## Progress
1 database, 2 admin page, 3 searching: built. 4 phone lookup and company check: next. 5 jobs page for users and review screen: not started.

## Next
1. Read the owner's first real run (`engine_log` source 'jobs', table `job_listings`) and fix what fails.
2. Chunk 4: phone from the official company site or business listing, with source URL; verify the company there too.
3. Later: more sources and pages per niche, background timer, daily check for closed jobs.
