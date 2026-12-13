# 082i. Start each agent job on the Firecrawl key with the most credits

Owner's runs kept ending "Per-request credit limit reached (46 credits)" even after the app's daily budget no longer limited a round (082h). Firecrawl cannot be sent a bigger limit than a key holds: the app used the first usable key without knowing its balance, so a key with about 46 credits left could be picked and the run ended when it ran dry. (Not proven; it is the reading that fits. The screen now shows the facts.)

- `lib/engine/agent.ts`: `keyCredits(key)` reads `GET /v2/team/credit-usage` (free; field `remainingCredits` or `remaining_credits`; null if unreadable). `rankKeys` orders the usable keys most credits first, leaves out keys under 50 credits, puts unreadable ones last, and caps each job at what that key holds. `startAgent` now returns `{ id, cap, note }`, where `cap` is the number really sent and `note` names the key slot and its balance. If no key has 50 credits, it says so with the best balance.
- `deep-actions.ts` returns the real cap and note. `deep.tsx` prints them: "Round 1: agent started with up to N credits. Key slot S, about B credits left on it."
- Tests: `agent-keys.test.ts`. NOT run by the author: tests, type check, Vercel build, live run. The response field name of the credit endpoint was read from Firecrawl's docs; the v1 page shows `remaining_credits`, the v2 schema shows a camelCase name. Both are read.
- If every key is low, nothing in the app can fix that: wait for the reset or add a key with credits.
