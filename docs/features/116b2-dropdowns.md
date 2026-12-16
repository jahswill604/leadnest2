# 116b2: every field on the manual job search is a dropdown

- `app/admin/jobs/panel.tsx`: Niche or role (All niches, then 27 niches and the 19 pilot roles), Country, State (Any state, 36 states and FCT), City (depends on the state; resets when the state changes), Job level, Job type, Remote jobs (Not included or Included).
- `lib/jobs/places.ts` (tested, `places.test.ts`): countries (Nigeria only for now), states (from `lib/locations.ts`), and main cities per state. A state with no cities listed shows "Whole state". Add cities in the `CITIES` table.
- Choosing a role (for example "Junior data analyst") searches that role name like a niche.
- Migration `20261217020000_job_filters.sql` from 116b was applied to Supabase `ppnarptiwftdgkwstklt` on 16 December 2026 and checked: 8 columns present (also in the public view), no access for anon or authenticated users.
