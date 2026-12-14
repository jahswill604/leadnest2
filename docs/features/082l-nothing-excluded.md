# 082l. No round leaves out Facebook or any site

Owner: no round may exclude Facebook or anyone; include every social platform and website, even if most leads come from one; go wide and think of more sites where each niche can be found.

- `lib/engine/agent-open.ts`: the exclusion machinery (`Exclude`, `FACEBOOK`, `buildOtherSitesBrief`) is removed. `goWide(budget)` now says "nothing left out", names Facebook and every other platform, tells the agent to think of other sites itself, and says Facebook may give most results but the other kinds of places must still be searched. `KINDS` grew from 14 to 21 entries (Threads, Snapchat, Pinterest, Tumblr, Discord, Nigerian property and car sites, job and directory sites, Nigerian blogs and news comments, Medium/Substack/WordPress/Blogger, church/school/estate/association boards, event and wedding sites, health/parenting/travel/tech/money forums, and "any other site you can think of").
- New `buildSweepBrief` (round 2 of all niches): goes through the kinds of places one at a time, Facebook included, for all niches.
- `deep-actions.ts`: phase `'sweep'` replaces `'other'`. `deep.tsx`: round 2 log line says "Sweeping every kind of place one by one, Facebook and all other sites."
- `SKIP_CHARS` 3,300 to 1,800 so the longer list still fits the 10,000 character prompt: with the real 9 niches and 400 skip links, open 9,164, sweep 9,705, follow-up 8,776. Fewer already-found links are sent; the app still skips saved posts itself.
- Tests: 162 of 162 pass (`tsx --test lib/engine/*.test.ts`, Node 22). `tsc --noEmit`: only the old `business.test.ts` error. NOT run: Vercel build, live run.
