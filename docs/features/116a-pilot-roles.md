# 116a: pilot roles and the 0 to 2 years rule

Code only. Not connected to the admin page or the runner yet, so nothing changes in the app.

- `lib/jobs/pilot-roles.ts`: 19 roles with alternative titles. Roles 1 to 5 (accountant, customer service, driver, security guard, administrative officer) keep all levels. Roles 6 to 19 (data entry, data analyst, BI analyst, front end, back end, full stack, WordPress or no-code, mobile, AI automation, AI operations, QA, IT support, UI/UX, virtual assistant) are junior only and are also searched once nationwide as remote.
- Place: Port Harcourt, Rivers, Nigeria (`PILOT_PLACE`).
- `pilotQueries(role)`: one search per title for Port Harcourt, plus one remote search for tech roles.
- `experienceOf(title, page)`: `junior` (0 to 2 years, entry level, intern, trainee, no experience needed), `above` (senior or lead title, or 3+ years, or a range that goes over 2), `unclear` (page does not say). Years count only next to the word "experience".
- `keepForRole(role, exp)`: junior roles drop `above`; `unclear` is kept with the flag "experience not stated"; the first 5 roles keep everything.
- Tests: `lib/jobs/pilot-roles.test.ts` (8 tests). `npm test` now also runs `lib/jobs/*.test.ts`.
