# Feature 111: open places (state and city dropdowns)

Branch `111-open-locations`, stacked on `110c-three-plan-cards`. Handoff 118.

## What users see
- Onboarding step 2 has a **state dropdown** (all 36 states plus FCT) and a **city dropdown**. No typing, so no wrong state.
- Only states with an open city can be picked. The others are greyed out and say "(coming soon)".
- A line under the state says "For now LeadNest works in Port Harcourt only." It is built from the open places, so it stays true when more are opened.
- Picking Rivers fills the city with Port Harcourt. "Your area" (for example GRA) stays as a typed answer.

## What the owner sees
- The owner account can pick any state. A state with no open city shows a typed city box.
- The owner's place is saved with the server key. The database refuses places that are not open for everyone else.

## How to open a new city (no code change)
Run one line in the Supabase SQL editor:

    insert into public.open_locations (state, city) values ('Lagos', 'Ikeja');

To close it again: `delete from public.open_locations where state = 'Lagos' and city = 'Ikeja';`
People already saved in a closed place are not changed.

## Files
- `supabase/migrations/20261216000000_open_locations.sql` (NOT applied yet): table `open_locations` (read by everyone, written by no browser), columns `profiles.business_state` and `profiles.business_city`, trigger `profiles_check_location`, and a one time fill of Rivers / Port Harcourt for everyone already in.
- `lib/locations.ts` (+ `lib/locations.test.ts`): the 37 names, `groupOpen`, `checkLocation`, `comingSoonNote`.
- `app/onboarding/page.tsx`, `components/OnboardingFlow.tsx`, `components/onboarding-location.css`, `app/onboarding/flow-actions.ts` (`saveAbout`).

## Not changed on purpose
- `profiles.city` stays Port Harcourt for everyone. It is the lead filter. Do not use business_state or business_city to filter leads yet.
- The finish rule in the database is unchanged, so people who finished before are never sent back.
- Showing the owner leads from other states and cities is NOT built: the engine only finds Port Harcourt leads today.
