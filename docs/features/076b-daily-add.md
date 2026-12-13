# 076 (part 2) Daily add of 5 new searches

Date 2026-12-13. Owner "go" given in chat. Built by the chat assistant through the GitHub connector, on branch `076-window-7days`.

## What it does
Once a day the heartbeat (`/api/engine/run`, every 30 minutes) calls `dailyAdd()` in `lib/engine/daily-add.ts`. It checks the clock itself: one batch per 20 hours, judged by the newest `sources` row with `origin='daily'`.
- Phrases: the AI (Groq, only when `GROQ_API_KEY` is set) writes up to 10 new ask phrases in the style of the winners; the winning phrases and `BASE_PHRASES` are always added. Every phrase passes `cleanPhrase` (1 to 4 words, finished, plain letters, no place in it).
- Places: 36 states and the FCT with their spellings, list `PLACES` in `lib/engine/daily-add-calc.ts`. One state per search, so the 5 searches of a day are in 5 states. The states rotate by day number, so all of them come round. **The list is from knowledge and is not checked: the owner should check it.**
- No repeats: a pair is skipped if the same phrase and place is stored on any platform in any status, blacklisted included (`keyFromUrl` ignores the platform prefix).
- Shape: `x:query:"phrase" "place"`, columns `phrase`, `place`, `niche='Ask phrases'`, `origin='daily'`, `generated_at`.
- Status: `proposed` while `engine_control.new_searches_auto` is false (it is false now), so the owner reviews them; `trial` when it is true.

## What it does NOT do yet
- The review screen (approve or reject proposed searches, and the manual/automatic switch button) is not built. Until then proposed rows just wait. The switch itself is the existing column `new_searches_auto`.
- Running the new searches on all 5 platforms with the 1 week window, and the winner or blacklist decision, are not built (planned 077 and 078). The current X picker (`x-pick.ts`) only runs trial searches that end in "Port Harcourt", so a trial search for another state will not run yet.
- The website and forum searches, and deleting the old engines, are not built.

## Switch
`DAILY_ENABLED` in `lib/engine/switches.ts`. Set false to stop the daily batch.

## Checked
- `lib/engine/daily-add-calc.test.ts`: 8 tests pass, run in the chat sandbox with Node on a copy of the file (the repo's own `npm test` and `tsc` were NOT run).
- `daily-add.ts` and the route change were NOT type checked or run. The first live check is: after deploy, wait for one heartbeat and look for 5 new `origin='daily'` rows with status `proposed`.
