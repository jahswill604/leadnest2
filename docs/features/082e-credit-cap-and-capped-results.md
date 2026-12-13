# 082e. Higher all-niches cap and capped-run results

Owner's all-niches run ended with "Per-request credit limit reached (189 credits)" and "Run ended: credit_limit_reached" while the Firecrawl account still had plenty of credits. The limit is the per-job `maxCredits` the app sends (`ALL_CAP`), not the account balance.

- `lib/engine/agent-limits.ts`: `ALL_CAP` 200 to 400. The button label follows it. The daily cap and the 1,500 per press cap still apply.
- `lib/engine/agent.ts` `readStatus`: for a run that did not complete, read the rows from `partial`, and from `data` if `partial` gave none, so a capped run keeps its results.
- `lib/engine/agent-capped.test.ts`: new tests for both.
- Not run by the author of this note: tests, type check, Vercel build, a live run. Why the job stopped at 189 and not 200 is a guess.
- Next: owner presses the All niches button again and reads the "Capped run check" line and the tally.
