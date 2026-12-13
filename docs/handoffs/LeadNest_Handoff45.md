# LeadNest Handoff 45 (13 December 2026, after feature 074)

## What is next and what has been done

**Next: feature 075, fix the 508 error. Then lead detail with a Save button (chunk 20).**

**Just done: 074, only short searches.** Long and unfinished searches were deleted for good on every platform, and the database now refuses new ones.

## What was found
Many searches used long phrases nobody types, such as "looking to buy a reliable". The words have to match exactly.

X test from 13 December, run before this handoff's session:

| Test search | Posts found |
|---|---|
| Long phrase, 1 day | 0 |
| Long phrase, 4 weeks | 0 |
| "looking for", 1 day | 2 |
| "looking for", 1 week | 9 |

## What 074 did
- Rule: the ask phrase has at most 4 words and does not end in a, an, the, reliable, good or trusted.
- Deleted about 173,000 searches (40,386 X, 33,227 each on Facebook, Instagram, Reddit and TikTok). Not restorable through the app.
- About 32,000 searches remain, including all 18 X winners and 3 Instagram winners.
- Leads were not deleted.
- Database trigger `block_long_query` on `sources` silently skips a long search on insert. Tested with one long search: it was not stored.
- `lib/engine/x-cycle-calc.ts`: AI phrases over 4 words or unfinished are dropped.
- Migrations: `20261213080544_park_long_x_phrases` (an earlier parking step that was in the database but not the repo) and `20261213083119_delete_long_searches`.
- Winners still take about 80% of X searches, so winners run first.

**Not checked:** no research round has been run since 074, so more leads are not yet proven. Project tests were not run; only the short-phrase rule was checked on its own.

## The 508 error (feature 075, not built)
`kickResearch` in `lib/engine/research.ts` calls the app's own `/api/engine/run?chain=1`. Vercel logs showed `research kick answered 508` (95 times in 24 hours). The likely cause is Vercel's loop protection.

Planned fix:
1. Remove the self-call.
2. Add a Supabase scheduled job that calls the engine every minute, only while research is running and not paused.
3. Keep GitHub as the backup and for the daily start.
4. Owner saves the trigger secret in Supabase (never in chat).

Trade-off: at most one step per minute, so 750 steps take about 12.5 hours. Some steps have also hit Vercel's 60 second limit.

## Where the project is

| Phase | Status |
|---|---|
| 1-5: setup, website, login, onboarding, database | Built (password reset untested) |
| 6: dashboard | Partly: feed in code, Saved is a placeholder, Settings read-only |
| 7: lead engine | Built; 508 error open |
| Unclear page (072-073h) | Built and deployed; live page not checked |
| 8: social connect and alerts | Not started |
| 9: testing and launch | Not finished |

## Order from here
1. 075: fix the 508.
2. Run research and check what the short searches find.
3. Lead detail and Save (chunk 20).
4. Saved page (chunk 21).
5. In-app alerts, then email alerts (chunks 31-32).
6. More and better sources (Reddit, Nairaland).

## Open items
- Owner decisions: websites credit share (25% or 50%), trial searches filling every slot, category Other, alert channel, 24 hour rule versus 28 day life.
- Unclear page: keep or delete the unused auto-apply code; cause of the "0 of 674 shown" is not confirmed.
- Feature notes are missing for some numbers, including 068 to 070c.
- **Before launch:** replace the Clerk secret key that is in the public repo, and keep the new one only in Vercel.

## For the next AI agent
- App: finds fresh requests from real people in Port Harcourt and alerts users by category.
- Repo `jahswill604/leadnest2`, branch `main` (public). Site https://leadnest2.vercel.app. Supabase ref `ppnarptiwftdgkwstklt`. Never touch the owner's other projects.
- Stack: Next.js 15, Clerk, Supabase, Vercel, Firecrawl, Groq.
- Read `HANDOFF.md` and `docs/features/` first. Check the database too: it can be ahead of the repo.
- Owner: Clyde, iPhone only, dictates messages. Use plain words.
- One small chunk at a time. Say what you will build and wait for "go". Push to `main`.
- After every feature: a note in `docs/features/`, update `HANDOFF.md`, and give a downloadable handoff in this layout.
- Only short searches. Delete long ones; do not park them.
- Never claim a build or test that was not run. No lead names, handles or phone numbers in the repo.
