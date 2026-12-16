# LeadNest HANDOFF 125 (16 December 2026): job search master plan

This is the one document to read for job search. It replaces the plans in Handoffs 121 to 124.

## 1. Goal
An admin presses "Search for job listing" and the app fills its job niches with recent, real, still-open jobs from real employers, with contact details.

## 2. Owner's requirements
- R1 Admin button that starts the search. Results populate the job niches in the app.
- R2 Optional niche (e.g. data analyst, office job). Blank = all niches. Filled = only that one, searched deeper.
- R3 Location matters.
- R4 Deep, wide search with Firecrawl agentic and normal search: job boards, career pages, LinkedIn, Indeed, anywhere. Up to 100 boards first, later 500 to 10,000 sites.
- R5 All niches covered, in batches or in parallel, running until thorough.
- R6 Posted no more than 14 days ago, and actively recruiting.
- R7 Open every job page. Real employers only. A consultancy post counts only if the page names the real employer and that name is not a consultancy.
- R8 Phone number from the listing; if absent, search the company online and attach it.
- R9 Each result shows listing link, description, responsibilities, requirements and other details.
- R10 Live activity streaming like the lead search.
- R11 A detailed handoff after every small feature.
- R12 Build, merge at once, then hand off. Do not ask before merging. (For THIS step the owner said: plan first, wait for "proceed".)

## 3. Working rules
Repo `jahswill604/leadnest2`, `main` deploys to production on Vercel. Supabase `ppnarptiwftdgkwstklt`. Also follow "Owner and rules" in HANDOFF.md: plain words, one small chunk per turn, never write keys or phone numbers in the repo.

## 4. What exists (on main)
- Tables `job_runs`, `job_run_niches`, `job_listings`; view `job_listings_public` (live and 14 days or newer).
- Page `/admin/jobs`: form, Search, Stop, live activity.
- `lib/jobs/niches.ts` (27 niches), `judge.ts` (screening rules), `run.ts` (one step = one niche: Firecrawl search, scrape, Groq `openai/gpt-oss-120b`, save).
- `app/admin/jobs/Driver.tsx` drives steps while the page is open.

## 5. Current failures (first real run, 16 December)
1. "Groq is busy" (HTTP 429). Likely cause: Groq's per-minute limit; each page sends up to 9,000 characters, calls run back to back, and the key is shared with lead search. Not confirmed from Groq's headers.
2. A busy niche is queued again every 30 seconds with NO retry limit, and each retry repeats the Firecrawl searches. This wastes credits.
3. "Could not refresh" on the live activity. Cause not checked. Possible: the refresh waits behind the long search step (Next.js runs server actions one at a time).
4. 0 jobs saved when last checked.
5. Form inputs unstyled; job lines labelled RESEARCH.

## 6. Target design
1. Discover: searches find job boards and career pages; store in `job_sources`. Agentic search only for thin niches, with a credit cap.
2. Collect: open list pages and sitemaps; put new job links in a `job_pages` queue. Each link is opened once.
3. Cheap checks first (code, no AI): date older than 14 days, closed wording, already known.
4. Read: AI extracts fields from the remaining pages, paced to the rate limit, waiting as long as Groq says.
5. Screen: recency, open, location, employer. Uncertain = review.
6. Verify company and phone: official website or business listing; store the source URL; never guess.
7. Publish to `job_listings`; users see the view.
8. Daily: recheck live jobs, close dead ones, revisit sources.

Runs in the background on the Supabase minute timer, several short steps, so the phone can lock. Progress is saved, so a failed step resumes without searching again.

LinkedIn and Indeed restrict scraping: not opened. Use licensed access, or find the same job on the employer's site.

## 7. Build order (one chunk each: build, merge, check, hand off)
| Chunk | Work | Done when |
|---|---|---|
| A | Fix failures: save found links before reading; respect Groq retry-after; limit retries; send less text; separate refresh from the search step | One real run finishes, no endless retry, live activity keeps updating |
| B | Background runner on the minute timer | Run finishes with the page closed |
| C | Input styling and JOBS label | Looks like the rest of admin on a phone |
| D | Review screen: approve or reject | Owner can clear `review` jobs |
| E | Phone lookup and company check | Live jobs show a sourced number or the apply link |
| F | `job_sources` discovery and revisits | Source list grows; new jobs come without fresh searches |
| G | Job listings page for users by niche and location | Users see only the public view |
| H | Daily closed-job check and daily credit cap | Dead jobs disappear; spend is bounded |
| I | Scale to hundreds, then thousands of sources | Measured cost per good job is acceptable |

## 8. Decisions for the owner
- Groq: stay on the current plan (slow) or upgrade.
- Daily Firecrawl credit cap for jobs.
- Whether a job with no phone number goes live (proposed: yes, with the apply link).

## 9. Honest limits
No search covers the whole internet. Many employers publish no phone number. "Still recruiting" can only be judged from the page.

## 10. Next
Wait for the owner's "proceed", then chunk A.
