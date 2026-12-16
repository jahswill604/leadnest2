# LeadNest HANDOFF 128 (16 December 2026): feature 116a, pilot roles

Read after Handoff 127 (plan, owner's upload; not in the repo yet), 126 and 125.

## Owner decisions this turn
- Start with a PILOT: Port Harcourt (Rivers), not Lagos. A few roles and rules first. Owner says when it works; then all roles and states.
- Roles: the 5 original (accountant, customer service, driver, security guard, administrative officer) plus junior tech roles (owner corrected: just junior roles, NO years limit; only senior titles are dropped): data entry, data analysis, BI, front end, back end, full stack, WordPress or no-code, mobile, AI automation, AI operations, QA, IT support, UI/UX, virtual assistant. Mostly junior, mostly tech for now.
- Owner wants a handoff after every small feature, and wants to test.

## Built (branch `116a-pilot-roles`)
- `lib/jobs/pilot-roles.ts`, `pilot-roles.test.ts`. See `docs/features/116a-pilot-roles.md`.
- `package.json` test script now includes `lib/jobs/*.test.ts`.

## Checked
- `npm test`: 316 tests pass (13 in `lib/jobs`, 7 of them new). `npx tsc --noEmit`: no errors.
- NOT run: Vercel build, any live search, any live Groq call. Not connected to the app, so the owner has nothing to test yet.

## Still open (owner)
1. Groq confirmed (HANDOFF.md says "Grok" = Groq). Handoff 127 asked again; treat as Groq.
2. Firecrawl credit limit (daily or monthly) not known. Account was warned "low on credits". Do not scale before this is known.
3. Show jobs with no employer phone: proposed yes.

## Next chunks (one per turn)
1. 116b: connect to the app. A "Port Harcourt pilot" button on `/admin/jobs` that queues these 19 roles for Port Harcourt (roles as the job_run_niches rows) and applies `keepForRole` in `run.ts`. Needs a small migration only if `job_run_niches` must store the role id (check first; `niche` may be reused).
2. Chunk A from Handoff 125: save found links before reading; respect Groq retry-after; cap retries; send less text; separate live refresh from the search step. Without this a real run still hits "Groq is busy" and retries forever.
3. Date, dedupe and scam rules, then employer phone lookup (Handoff 127 sections 4 and 6).
4. Pilot check: Port Harcourt, 5 roles, 7 days; hand-check a sample; record credits and misses.

## Rules kept
No keys, lead names or phone numbers in the repo. One small chunk per turn. Never claim a test or build that was not run.
