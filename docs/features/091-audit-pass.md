# 091: audit pass (read-only review plus two small fixes)

Date: 2026-12-14. Owner asked for a full senior-developer audit before launch.

## What was checked (by reading the code through GitHub)
- `agent-run.ts`, `agent-run-calc.ts`, `agent-thread.ts`, `agent-switch.ts`, `agent.ts`
- `catchall-run.ts`, `catchall-calc.ts`, `catchall-state.ts`, `catchall-round-calc.ts`, `catchall-redirect.ts`
- `firecrawl.ts`, `social.ts`, `check-intent.ts`
- `app/api/engine/run/route.ts`, `app/admin/control-actions.ts`, `app/admin/layout.tsx`

## NOT done (could not be run from the chat)
- `tsc --noEmit`, the test suite, `next build`, any live call. The chat has no network and no copy of the repo.
- A full unused-code scan (needs the import graph of the whole repo).

## Fixed
1. `agent-run.ts`: a result the database refuses for good (Postgres error class 22 or 23) is now marked handled and logged, instead of being retried every step for ever (it held the run and the lock).
2. `app/api/engine/run/route.ts`: the 30 minute heartbeat now also WATCHES an open agent run when Automatic is OFF (it never starts one then). Before, a run started by the owner was only read by the minute timer, which only calls while a research is open.

## Findings left for the owner (see the handoff)
Security: Clerk secret key in the public repo. Dead-code candidates, wording that still says 28 days, and the checks that still need a real build.
