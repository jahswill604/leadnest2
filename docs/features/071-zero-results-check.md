# 071: zero-results check and city spelling test (2026-12-13)

## What was BUILT
- `lib/engine/social.test.ts`: a test that seven spellings of Port Harcourt (hyphen, case, one word, double space) never give the reason `not Port Harcourt` on an X post. No app code changed. Not run (no tool to run code in this session).

## What was CHECKED (read only)
- Market Square: live site and sitemap both show 1,015 requests, 0 unsaved. The 0 result is correct.
- X: the real Port Harcourt requests found by re-running the winner queries were already saved.
- One real post (`@KDbaby_`, 12 Dec 14:26 UTC) was rejected as `not Port Harcourt` because it said `Port-harcourt`. The city check in feature 053 had no hyphen; 068/069 added it. The test keeps it fixed.
- Today's allowance was 131 credits, and winners rest 6 hours, so 8 trial searches ran with 0 results.

## Correction
- About 39,600 X trial queries are QUEUED, but only about 212 trial searches have ever run. All found 0, which does not prove filler-word queries are worse. No filter was added.

## Open owner decisions
- Websites credit share: 25% (feature 068a) or 50% (feature 070c).
- Whether trial searches may use every slot when no winner is due (owner rule 062).

Full detail: `docs/handoffs/LeadNest_Handoff40.md`.
