# 079a One city rule for X, other platforms and websites

Date: 2026-12-13. Owner decisions (Clyde): every source gets the same scan; clear Port Harcourt posts are shown to users; clear posts for another state are saved in `leads` under that state (not in the Unclear list) and hidden from users; unclear posts go to the Unclear list; a post that names more than one city is never rejected, the AI decides which one it is about.

## How it works
- `lib/engine/cities.ts`: new `namedCities(text)` lists every city a post names (Port Harcourt first). The Port Harcourt word list (`PH`, `PHILIPPINES`) moved here from `social.ts`. `detectCity` (feature 078) is kept for its tests but no runner uses it any more.
- `lib/engine/social.ts`: `parseXPost` has a new option `anyCity`. With it, a post that names any known city passes the city rule, and the lead gets the first city named (Port Harcourt first). A post that names no city at all is still rejected as "not Port Harcourt". Without `anyCity` nothing changes.
- `lib/engine/check-intent.ts`: `screenLead(lead, { chooseCity: true })`. A post that names one city keeps it (plain code, no AI cost). A post that names several cities: the same single AI call that checks the intent also picks one city (`ai-intent.ts`, new `cities` argument and `AiVerdict`). If the AI is not reachable, answers "unknown" or names a city that is not in the list, the post is held as Unclear with the reason, never dropped. Without `chooseCity` nothing changes.
- Used by: X (`social-run.ts`, replaces the 078 special case), Instagram, TikTok, Reddit and Facebook posts (`other-parse.ts`, `other-run.ts`; a comment under a reel keeps the reel's city), and website blocks (`other-parse.ts`, `sites.ts`).
- A clear post for another city is stored under that city and the log says "KEPT for <city>". It does not count as a saved Port Harcourt lead and does not promote the search or the site.
- A post rejected for doubt (too old, no clear request, weak) is still kept in the Unclear list, now under the city it names (it used to always say Port Harcourt).
- Tests: `cities.test.ts` (namedCities, anyCity) and new `check-intent.test.ts` (one city, two cities with the AI off, the AI picking, bad AI answers, no `chooseCity`). The AI is faked in the tests.

## Things to know
- More posts now reach the AI intent check, because posts for other cities are no longer rejected before it. That is more Groq calls, not more Firecrawl credits. The extra city choice costs no extra call.
- When the AI moves a two-city post away from Port Harcourt, its area becomes the city name (neighbourhoods are known for Port Harcourt only).
- Not changed: Market Square (it already keeps every city; checked only in part) and the Market Square check in `held.ts`. That is 079b.
- Not changed: onboarding stays Port Harcourt only; the feed shows a user only their own city.

## Not checked
- `npm test`, type check and `next build` were not run (no way to run them from the chat). The tests were written against the code but never executed.
- Nothing was checked on the live site.
- Whether the database has a rule that limits `leads.city` to a list.
