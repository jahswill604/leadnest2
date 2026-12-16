# 116a: pilot roles and the junior rule

Code only. Not connected to the admin page or the runner yet, so nothing changes in the app.

- `lib/jobs/pilot-roles.ts`: 19 roles with alternative titles. Roles 1 to 5 (accountant, customer service, driver, security guard, administrative officer) keep all levels. Roles 6 to 19 (data entry, data analyst, BI analyst, front end, back end, full stack, WordPress or no-code, mobile, AI automation, AI operations, QA, IT support, UI/UX, virtual assistant) are junior only and are also searched once nationwide as remote.
- Place: Port Harcourt, Rivers, Nigeria (`PILOT_PLACE`).
- `pilotQueries(role)`: one search per title for Port Harcourt, plus one remote search for tech roles.
- `experienceOf(title, page)`: `junior` (title or page says junior, entry level, intern, trainee, graduate, no experience needed), `above` (senior, lead, manager, director, head, principal, chief or architect in the title), `unclear` (does not say). No years limit: owner said "just junior role".
- `keepForRole(role, exp)`: junior roles drop only `above`; `unclear` is kept with the flag "experience not stated"; the first 5 roles keep everything.
- Tests: `lib/jobs/pilot-roles.test.ts` (7 tests). `npm test` now also runs `lib/jobs/*.test.ts`.
