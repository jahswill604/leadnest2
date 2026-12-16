# LeadNest HANDOFF 124 (16 December 2026): first run check and coverage plan

Read Handoffs 121 to 123 first. No code changed in this step.

## Seen on the first run
- Run "Data, Port Harcourt" stayed `queued` at 05:46 UTC; 0 jobs. The owner saw no streaming. His screen did not show the newer log line, so the page was probably an old copy from before the deploy (not confirmed). Ask him to close and reopen it.
- Job page inputs are unstyled, and job log lines are labelled RESEARCH (card label in `app/admin/live-log.tsx`).

## Coverage plan the owner wants (not built)
1. Background runner on the Supabase minute timer while a job run is open, so the phone can lock. Today the open page drives it.
2. `job_sources` table: job boards and employer career pages, discovered by search, growing over time, with last checked time and how many good jobs each gave.
3. Daily crawl of due sources (sitemaps or list pages), opening only new links. Search is for finding new sources and filling thin niches.
4. More search wordings per niche (job titles, areas, remote), several steps per niche until a few searches in a row find nothing new.
5. A daily credit cap for jobs, separate from the lead search.
6. LinkedIn and Indeed: licensed data only.

## Next
Confirm the first run works, fix the look and label, then build item 1, then 2.
