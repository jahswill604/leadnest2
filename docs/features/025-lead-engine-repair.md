# 025 Lead engine repair (Step 0)
Date 2026-12-11.

What was made: fixed the broken leftover from chunks 24 and 25 (see 024).
- `lib/engine/lead.ts` rewritten against the current `types.ts`, `score.ts`, `niche.ts` and `fingerprint.ts`. `buildLead(parsedLead, now)` returns a `leads` row (`LeadRow`) or `null` (older than 28 days, or cold with score under 50, via `decide`).
- `lib/engine/lead.test.ts` added: 4 tests (hot X request, direct phone post, quality cold stored, weak cold and over 28 days rejected).
- `package.json`: `npm test` runs `tsx --test lib/engine/*.test.ts`; `tsx` added as a dev dependency.

NOT done: `lib/engine/engine.test.mjs` (leftover of the overwritten first version) is still in the repo. The delete was not approved in time. It is harmless: `tsconfig` includes only `.ts` and `.tsx`, and the `test` script only runs `*.test.ts`. Delete it when convenient.

Rules in `buildLead`: source is `marketsquare.africa (from X)` for a profile contact, else `marketsquare.africa`; poster is `@handle` taken from the X link, else null; area is a known Port Harcourt area found in the title or location, else `Port Harcourt` (an area also counts as "specific" in the score); urgency is `Urgent` or null; niche comes from `niche.ts`.

Which notes are right: `022-lead-engine-parse-score.md` describes the current code. `023-lead-engine-library.md` describes the overwritten first version (for example `pickNewPages`, `lastmod`) and is out of date. Do not follow it.

Verified: the 4 new tests pass on Node 22 against a copy of the logic (simplified niche map). The full `npx tsx --test` run, `tsc` and `next build` were NOT run (no network in the AI sandbox); Vercel builds it.

Owner must do: check the Vercel deployment for this commit and send the error line if it is red.

Next: check the parser on one real Market Square request page, then chunk 26.
