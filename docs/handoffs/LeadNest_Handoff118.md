# LeadNest HANDOFF 118 (15 December 2026): Open places, chunk 111 (state and city dropdowns)

Repo `jahswill604/leadnest2`. Branch `111-open-locations`, stacked on `110c-three-plan-cards` (then `110b-business-plan-code`, `110a-business-plan-database`). Feature notes: `docs/features/111-open-locations.md`. Read Handoff 117 first. The same file is in the repo at `docs/handoffs/LeadNest_Handoff118.md`.

## Owner request (15 Dec 2026)
- Onboarding: the state must be a dropdown of all states, so nobody types a wrong one.
- Only Port Harcourt can be chosen for now. Other states show "coming soon". A line says LeadNest works in Port Harcourt only.
- The owner (admin / Pro) can see more than one state and city. Normal users only get a place after the owner opens it.

## What 111 built (code is pushed; NOT run)
- `lib/locations.ts`: the 36 states plus FCT, `groupOpen`, `checkLocation`, `comingSoonNote`. Tests in `lib/locations.test.ts`.
- Onboarding step 2 (`components/OnboardingFlow.tsx`): state dropdown (closed states greyed, "(coming soon)"), city dropdown (only open cities; Port Harcourt fills in by itself when Rivers is picked), the note "For now LeadNest works in Port Harcourt only.", and "Your area" (GRA, Trans Amadi) as a typed answer.
- `app/onboarding/page.tsx`: reads the open places from the table (falls back to Port Harcourt if it can not be read) and the saved state and city in a separate query, so the page still opens if the migration is not applied yet.
- `app/onboarding/flow-actions.ts` (`saveAbout`): checks state and city on the server. Normal users are saved with their own login. The owner is saved with the admin client so any place is allowed.
- Migration `supabase/migrations/20261216000000_open_locations.sql` (NOT APPLIED): table `open_locations` (everyone can read, no browser can write), columns `profiles.business_state` and `profiles.business_city`, trigger `profiles_check_location` (only open places, except the server key and migrations), and a one time fill of Rivers / Port Harcourt for everyone already in (where `profiles.city` is Port Harcourt).

## How to open a new city (no code change)
Run in the Supabase SQL editor: `insert into public.open_locations (state, city) values ('Lagos', 'Ikeja');`
Close it: `delete from public.open_locations where state = 'Lagos' and city = 'Ikeja';`

## Decisions taken (tell the owner)
- All 37 names are shown, with unopened ones greyed. Reason: it looks like a growing product. Easy to change to "Port Harcourt only" later.
- `profiles.city` is NOT touched. It is the lead filter and stays Port Harcourt. The new columns are only the person's own place.
- The database finish rule is unchanged, so nobody who finished before is sent back to onboarding.
- Waitlist for "coming soon" states: NOT built. The owner did not answer; it is the next small chunk if wanted.

## NOT built (be plain)
- The owner seeing leads from other states and cities in the dashboard. The engine only finds Port Harcourt leads today, so there is nothing to show. Needs its own chunk (111b) when the engine covers a second city: dashboard filter by `business_state` and `business_city` for the owner, and for users only in open places.
- Editing the state and city after onboarding (Settings). Today the preferences editor only edits niches, neighbourhoods and lead strength. Add later.
- An owner screen to open and close places. For now it is the SQL line above.

## Tested
NOT run by anyone: `npm test`, `npx tsc --noEmit`, `npm run build`, a phone test, the migration. Vercel build of `111-open-locations` not checked. Only read the existing code before writing.

## What only the owner can do
1. Say "apply it" and the migration goes to Supabase (project `leadnest`), or run it in the SQL editor. Apply it BEFORE testing the preview: without it, saving step 2 fails with "We could not save that".
2. Phone test onboarding step 2: pick Rivers, Port Harcourt appears; try a greyed state; try as the owner account (any state, typed city).
3. Answer: waitlist for coming-soon states now or later?

## Known issues carried over from Handoff 117
- Nobody can buy Business. Do NOT set anyone to Business before 110d.
- 110d (Paystack two prices) is still NOT built and is next in the main plan.
- Dead code to delete after the build is green: `components/OnboardingWizard.tsx`, the `saveOnboarding` action in `app/onboarding/actions.ts`, the `onboarding-draft` session key.
- If anything else imports `OnboardingFlow` or `saveAbout`, it needs the new props (`openLocations`, `isOwner`) and fields (`state`, `city`). I only found `app/onboarding/page.tsx`; a repo search was not run.
- Merge order: 110a, 110b, 110c, 111, 110d (or 111 after 110d). 111 has no pull request yet.

## Next steps
1. Owner approves the migration; apply it; check the Vercel build is green; run `npm test`, `npx tsc --noEmit`, `npm run build` in a real environment.
2. Phone test (above).
3. Then 110d (Paystack two prices), or the waitlist, or 111b (owner sees other cities), as the owner chooses.

## How to work (same as before)
One chunk at a time on its own branch. Push at once. `push_files` replaces whole files: read a file again before rewriting it. A new numbered handoff after every feature, attached as a download. Best practice first, one line on why. Say plainly what was not run. Separate "what I did" from "what only you can do". Changes go to the main project: be careful.
