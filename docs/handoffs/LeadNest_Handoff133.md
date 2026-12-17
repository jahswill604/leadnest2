# LeadNest HANDOFF 133 (17 December 2026): no-city posts go to Unclear

Read after Handoff 132, 131, 130, 129. Handoff 131 has the project in short, the owner decisions and the "How to work the same way" rules. All of it still applies, with `docs/WORKFLOW.md`. Feature note: `docs/features/133-no-city-to-unclear.md`.

## Why this was built
The research agent skipped real requests with the log line "Agent: skipped (not Port Harcourt)". The cause: the agent runner's parser rejected any post that names no known city, and the log used the wrong words. Example: a request for a phone vendor that names no place.

## What was done
Branch `133-no-city-to-unclear` (from `main`), NOT merged. Files: `lib/engine/cities.ts`, `types.ts`, `social.ts`, `agent-run.ts`, `social.test.ts`, this handoff and the feature note.
- New option `allowNoCity` in `parseXPost`. Only the agent runner uses it.
- A no-city post gets city `Unknown` (never Port Harcourt) and is saved as `unclear`, reason "no city named, check where it is".
- Every other rule is unchanged. Other callers are unchanged.

## Checked
- NOT run: `npm test`, `npx tsc --noEmit`, the Next build, any live search, any live Groq call.
- FIRST THING for the next worker: check out the branch, run `npm test` and `npx tsc --noEmit`. If the new test "allowNoCity keeps a real request that names no city" fails, look at `detectAction` and `judgeIntent` first: the test text is the real post with its place words taken out, and its pass depends on those rules.
- Check that `public.leads.city` accepts the text `Unknown` (no constraint or enum). If the database refuses it, the log says "dropped ...: the database refused it" and nothing is lost but the lead.
- Check how the Vercel preview shows an Unclear lead with city Unknown.

## Owner steps now
1. Open the pull request, wait for the Vercel preview, and check the build is green.
2. Merge it. Do NOT press Find leads now with the agent until it is merged (it still runs the old code).
3. After the next agent run, open the Unclear page and look for "no city named". Tell the next worker how many were real requests.

## Next (one small chunk each)
1. **Groq decides.** Send the no-city unclear posts to the existing Groq review (`ai-review.ts`, `reviewBatch`). Find how unclear leads are reviewed today first (`unclear-calc.ts` only lists them; `saveItem` says "waiting for you"). A post Groq confirms as a real request is kept. Reuse the existing function.
2. **Other callers.** Check every other caller of `parseXPost` with `anyCity` (likely `catchall-run.ts`, `other-run.ts`, `x-cycle.ts`, `social-run.ts`) and ask the owner before applying the same change.
3. **Search wider (best practice, owner asked).** Tag by city and never filter; add a small set of Nigeria-wide phrases without a city (Pidgin too: "una", "abeg"); give the wide search its own small credit share; measure good leads per credit before going wider; add an on/off switch. Look at the 1451 of 650 credit overspend first (old Handoff 88 note). Keep the agent brief on Port Harcourt until the owner decides.
4. **Unclear page.** Add a "No city" group to `WHY_LIST` and `whysOf` in `unclear-calc.ts` (with tests), so these posts do not sit under "Other".
5. **Housekeeping.** Root `HANDOFF.md` is stale (it still says Handoff 112; the newest was 132). It was NOT updated in this chunk because it is a 10 KB file replaced whole by the push tool. Add a top entry pointing to Handoff 133, and update `docs/BUILD_PLAN.md` and `docs/PROJECT_HISTORY.md` (also not done).

## Open owner questions
1. Should the agent brief still ask for Port Harcourt only, or widen?
2. Should the same no-city rule apply to the web search, X and other platforms?
3. Should Groq keep a confirmed no-city request visible to Port Harcourt users, or only to the owner until the city is known?

## Token credit
Read only the files you need, edit in small steps, do not re-read what you just wrote, do not repeat searches, and never start a live search that spends Firecrawl or Groq credits without the owner saying so.
