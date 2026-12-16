# 116b: manual search filters (job level and job type)

Migration `20261217020000_job_filters.sql` (additive; NOT applied yet). Branch `116b-manual-filters`.

- `/admin/jobs` manual form: new "Job level" (Any, Junior, Senior) and "Job type" (Any, Full-time, Part-time, Contract, Internship). Niche, country, state, city and remote work as before.
- `lib/jobs/filters.ts` (tested, `filters.test.ts`, 5 tests): the words added to the search queries, and the keep or drop rules.
  - Level: Junior drops senior titles; Senior drops jobs that say junior; a job that does not say is kept and flagged "level not stated".
  - Type: a page that names a different type is dropped; a page that does not say is kept and flagged "job type not stated".
- `run.ts`: the AI also reads `job_type`; the rules run after the date and employer screening; skipped jobs are logged with the reason; saved jobs store `level`, `job_type` and `flags`.
- Database: `job_runs.level`, `job_runs.job_type`; `job_listings.level`, `job_type`, `flags`; the public view is created again to include them.
- Not built here: the automatic "pilot" button (116c).
