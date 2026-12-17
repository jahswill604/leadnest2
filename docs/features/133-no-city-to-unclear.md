# Feature 133: a post that names no city is held as unclear, not skipped

Owner (2026-12-17): the research agent was throwing away real requests, for example a Facebook post asking for a phone vendor, and logging "skipped (not Port Harcourt)".

## Cause
`parseXPost` (`lib/engine/social.ts`), in the `anyCity` branch: a post that names NO known city was rejected with the reason "not Port Harcourt". The words were misleading. The rule was "no city named", not "outside Port Harcourt". The post never reached the intent check. This was Known gap 4 in the old HANDOFF.md.

## What changed (agent runner only)
- `cities.ts`: new `UNKNOWN_CITY = 'Unknown'` (the Unclear page already shows a missing city as "Unknown").
- `types.ts`: `ParsedLead.cityUnknown?: boolean`.
- `social.ts`: new option `allowNoCity` (used with `anyCity`). A post that names no city is no longer rejected. Every other rule still applies (repost, bot, job post, advert, seller bio, date, clear request, intent, poster). The lead gets city `Unknown` and `cityUnknown: true`. It is NEVER given Port Harcourt (the old fallback `?? PORT_HARCOURT` would have done that). Without `allowNoCity` nothing changes, so the web search, X and the other callers behave as before.
- `agent-run.ts` (`saveItem`): passes `allowNoCity: true`. A lead with an unknown city, or with no date, is never "clear": it is saved as `unclear` with the reason "no city named, check where it is" (and/or "no date shown, check it is recent"). Live log line: "UNCLEAR, waiting for you (no city named, check where it is): <link>".
- `social.test.ts`: 4 new tests.

## Behaviour
A real request with no city now waits in Unclear (city Unknown). It is hidden from Port Harcourt users until someone decides. Adverts, job posts, reposts and old posts are still skipped for their own reasons.

## NOT done yet
- Groq does not yet review these automatically (next chunk). Today the owner decides on the Unclear page.
- Web search, X, Market Square and other platforms are unchanged.
- The agent brief still asks for Port Harcourt only (owner to decide).
- The Unclear page filter list (`WHY_LIST` in `unclear-calc.ts`) has no "No city" group; these posts show under "Other".

## Checked
NOT run: `npm test`, `npx tsc --noEmit`, the Next build, any live search, any live Groq call, any database write. Written by hand from the GitHub files without a local copy.
