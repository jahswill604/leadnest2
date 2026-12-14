# 089 - Keep searching until a round runs dry (14 Dec 2026)

## Owner's words
The search must not stop after 2 searches. Groq keeps writing new queries and the engine keeps searching until it sees that no new leads come back. Then it stops, and tries again later. Work like the Firecrawl agent's search loop.

## Why it stopped (found in the code, not guessed)
1. A phrase searched in the last 3 hours was "not due" (`DUE_HOURS` in `catchall-run.ts`). Only 8 starting phrases existed, so after a few searches nothing was due.
2. Groq was asked once per 3 hours, 8 phrases at a time, never in the middle of a run, and was never told what the results sounded like.
3. When nothing was due the timer stopped quietly ("Every search phrase was used in the last 3 hours", `catchall-switch.ts`), and a step with nothing new rested 4 hours (`bookStep`).
4. A step also only has time for about 2 searches (30 second step, 15 to 20 seconds each). This is slow, but it was not what stopped the engine.

## What it does now (a ROUND, like the Firecrawl agent: search, read, try a new angle, stop when nothing new)
- A round starts when the engine is not resting. Every phrase is searched once in a round (due = not searched since the round started).
- When fewer than 4 phrases are waiting, Groq is asked right away (no 3 hour wait), at most 8 times per round. It is shown how this round's results word their requests (links, handles and phone numbers removed).
- Any new request (real or unclear) resets the "dry" count. 6 searches in a row with nothing new end the round. The round also ends when no phrase is left and Groq cannot write new ones.
- Only a finished round makes the engine rest 4 hours. After the rest a new round starts. A round open for 12 hours is closed.
- The round is saved in `engine_kv` key `search_round`. The live log shows "new round", "round: N searched, M in a row with nothing new", "round finished: ...", and a clear line when `GROQ_API_KEY` is missing.

## Files
- New: `lib/engine/catchall-round-calc.ts` (+ `.test.ts`, 8 tests, run and passing with Node's test runner).
- Changed: `catchall-run.ts`, `catchall-topup.ts` (`force`, `words`), `catchall-switch.ts` (early stop removed).
- Not changed: `catchall-state.ts` (the round has its own key, so its tests are untouched), `search-step.ts`, `catchall-budget-calc.ts`.

## Numbers the owner can change (constants in `catchall-round-calc.ts`)
`DRY_LIMIT` 6, `MAX_TOPUPS_PER_ROUND` 8, `READY_MIN` 4, `MAX_ROUND_HOURS` 12.

## Not done / not verified
- NOT run: `tsc --noEmit`, the full test suite, the Vercel build, a live Groq call, a live search.
- Still about 2 searches per step. Next idea: run 2 or 3 searches at the same time inside a step.
- Short ask phrases are a small space ("I need", "who knows"...). Groq will run out of new ones; the dry rule then ends the round. If that happens early, the phrases need niche or place words (a separate decision).
