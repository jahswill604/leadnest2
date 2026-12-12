# 035 Daily trigger (chunk 27)
Date 2026-12-12.

What was made: the route `GET /api/engine/run` now accepts `ENGINE_TRIGGER_SECRET` (new, set in Vercel 2026-12-12) or the old `CRON_SECRET` (unchanged). The caller is a free GitHub Actions schedule, `.github/workflows/engine-run.yml`, every 2 hours at minute 17 plus `workflow_dispatch` for a manual run. Vercel's free plan allows only one cron run a day, too few to spend a day's credits, so no `vercel.json` cron was added.

The workflow file was NOT pushed by the AI: the GitHub connector gets 403 'Resource not accessible by integration' on `.github/workflows` (no workflow permission). The owner creates it in the GitHub app: Add file, Create new file, name `.github/workflows/engine-run.yml`, paste the YAML from the chat. Check the repo for that file before assuming the schedule runs.

Why every 2 hours is safe: each call first checks the pause switch and the daily credit budget (feature 034); when the day's credits are used up it returns 'daily credit budget used up' and spends nothing. One call does at most one Market Square slice (20 pages) and one X slice (8 queries). About 12 calls a day, about 360 Actions minutes a month at most.

GitHub repo secrets the OWNER adds by hand (Settings, Secrets and variables, Actions): `ENGINE_TRIGGER_SECRET` (same value as in Vercel) and `ENGINE_URL` = `https://leadnest2-lk9j.vercel.app` (no trailing slash). Without them the workflow fails with a clear message.

Risks: the project has Vercel Deployment Protection on (SSO, all except custom domains). If the workflow gets HTTP 401 with an HTML page, the vercel.app address is protected; then turn off protection for production in Vercel or add a protection bypass header. GitHub pauses schedules on public repos after 60 days without commits. Scheduled runs can start a few minutes late. Vercel needs a redeploy after the new variable (this push triggers one).

Not run live yet. First test: add the secrets and the file, open Actions, run 'Run lead engine' by hand, read the answer (JSON with `ran`).
