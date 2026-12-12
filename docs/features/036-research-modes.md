# 036 Manual and Automatic research
Date 2026-12-12. Changes feature 035 (owner correction: no research every 2 hours). The Manual run was changed again by feature 037 (steps run on the server, the phone can lock); read 037 for how a research is driven.

Owner decision: research is MANUAL until the owner switches it to Automatic on /admin. Manual: nothing starts by itself; the owner presses 'Run research now'. Automatic: one research starts every 24 hours (24 hours after the last start; the first starts at the next ping), and the owner can still press the button. The owner can watch a research on /admin and switch back to Manual at any time.

How a research works: one research = several queue steps (each one Market Square slice of up to 20 pages and one X slice of up to 8 queries) until today's credit allowance (feature 034) is used up, the engine is paused, there is nothing new, or 80 steps. State lives in `engine_control` (`auto_mode`, `research_active`, `research_started_at`, `research_finished_at`, `research_steps`, `research_credits`, `research_note`); default is Manual. A research open for 20 hours is closed as timed out.

Heartbeat: the GitHub Actions ping (`.github/workflows/engine-run.yml`, every 30 minutes) calls `/api/engine/run`. It is only a heartbeat, not research every 30 minutes.

Files: `lib/engine/research-calc.ts` + test, `research.ts`, `app/api/engine/run/route.ts`, `app/admin/page.tsx`, `actions.ts`, `research-panel.tsx`, migration `20261212020000_research_mode.sql` (applied).

Workflow file: the GitHub connector cannot write `.github/workflows` (403, tried with two tools, again on 2026-12-12). The owner created `.github/workflows/engine-run.yml` by hand on GitHub (checked on main). On 2026-12-12 `ENGINE_TRIGGER_SECRET` in Vercel was replaced with a new value (production and preview); the production address is `https://leadnest2-lk9j.vercel.app`. The owner added the same secret and `ENGINE_URL` as GitHub Actions repository secrets and ran the workflow by hand: green. Manual mode works without the workflow.

Not run live. `tsc` and `next build` not run (sandbox has no network); Vercel builds are the check.
