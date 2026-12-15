# 113: job listings database

Migration `20261217000000_job_listings.sql`. Applied; rolled-back rule checks passed.

- `job_runs`, `job_run_niches`: one admin search and its progress per niche.
- `job_listings`: jobs with status live, review, rejected or closed.
- `job_listings_public`: live jobs posted in the last 14 days. The app reads this.
