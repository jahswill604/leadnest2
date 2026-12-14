# 082j. Why an all-niches run came back empty, and the fix

Owner's run (key slot 6, 800 credits, so 082h and 082i worked) ended in 1m05s with 0 found and 0 credits. Its live feed shows the agent searched with dates in quotes ("December 2026", "Friday, 11 December 2026", "On Dec 12" 2026), which match nothing, spent effort on whether pages were fresh, and submitted an empty list.

The same open prompt run on Firecrawl's agent in chat (before this fix) returned 6 requests; the prompt with this fix returned 17 across 8 of the 9 niches (all public Facebook group posts, dates not confirmable). Run-to-run results vary (earlier chat runs: 3, then 7 on a follow-up). Credits showed as 0 in chat, so cost is unknown.

- `lib/engine/agent-open.ts`: the brief now says (1) do not put dates or month names in search words, (2) a post with an unconfirmable date is still a valid lead, return it with posted_at empty, (3) do not stop early, an empty answer is almost always wrong, change wording and sites and use most of the credits. `SKIP_CHARS` 4500 to 4000 so the longest prompt with a full skip list is 9,287 of the 10,000 character limit.
- `deep.tsx`: if round 1 finds nothing new, the press no longer stops; it runs the next round (all-niches: the follow-up brief on every niche). It stops when a later round finds nothing new.
- Tests: 20 agent tests pass in a clone of the repo (`npx tsx --test lib/engine/agent*.test.ts`). NOT run: type check, Vercel build, live app run.
- Not changed, a possible cause if results are still thin: the app also sends `exchange: { enabled: true }` and `location: { country: 'NG' }`, which the chat test did not. Chat results cannot show whether those matter.
- Undated results are kept by the app (shown as "date unknown"); Facebook pages usually give no readable date.
