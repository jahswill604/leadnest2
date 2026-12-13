# 082f. All-niches job runs follow-up rounds on the thin niches

Owner wanted more leads. Test in chat with the app's own all-niches prompt on Firecrawl's agent: round 1 (every niche in one prompt) returned 3 requests in 2 niches (Real estate, Cars). A follow-up on the same thread, asking only for the 7 empty niches with at least 4 differently worded searches each (Nigerian English and Pidgin), returned 7 more in 5 niches (Phones and electronics, Fashion, Home services, Events, Business services). Credits used were reported as 0 in that chat test, so the cost per round is not known. Dates were mostly not confirmable.

- `lib/engine/agent-followup.ts`: `buildFollowUpBrief` (only the listed niches, at least 4 searches each, Pidgin examples, `site:` searches, skips links already found).
- `lib/engine/agent-limits.ts`: `ALL_ROUNDS = 3`.
- `deep-actions.ts`: `startAllNichesAction(skip, pressLeft, only = [])`; with `only` it uses the follow-up brief.
- `deep.tsx`: the All niches button runs up to 3 rounds. After round 1, each round names the niches with fewer than 2 results so far and skips links already found. It stops when a round finds nothing new, every niche has 2 or more, the press cap is near (1,500), or credits run out. A round that hits its cap no longer ends the press.
- Tests: `agent-followup.test.ts`. NOT run by the author: tests, type check, Vercel build, a live app run. The app starts a new job per round (POST /v2/agent); it does not use Firecrawl's threadId, so a round does not carry the agent's memory of the earlier one.
- Cost: up to 3 rounds of 400 can exceed the app's daily cap (800 a day). A round that cannot start says how many credits are left.
