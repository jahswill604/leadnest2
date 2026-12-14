# 082q: log why Firecrawl answers 429 when an agent round starts (14 December 2026)

## Why
Owner's run after 082p: round 1 ended (3 credits, nothing kept), then round 2 hit "Firecrawl per-minute limit" and the screen waited 60 seconds, several times. The app threw away the body of Firecrawl's 429 answer, so the real reason was not known. A plain per-minute limit should clear in 60 seconds; repeated waits that do not clear it suggest another 429 reason (for example a cap on jobs running at once). This is a guess.

## Built
- `lib/engine/agent.ts` `startAgent`: on a 429 from `POST /v2/agent`, read the `Retry-After` header and the first 200 characters of the body, per key slot, and add them to the error: "Firecrawl per-minute limit on N key(s), try again shortly. Firecrawl said: slot X: 429, retry-after Ns, <message> | ...". The start of the message is unchanged, so the 082p retry still matches it.
- Nothing else changed.

## NOT run
Tests, `tsc`, Vercel build, live run. Pushed through the GitHub connector; the file was rewritten whole from the version at 2bf8daa with only the lines above edited.

## Next
1. Owner presses All niches, Port Harcourt, sends the log (the "Firecrawl said" text).
2. Depending on the text: wait longer, wait for the running job, or poll only the key that started the job.
3. Then Market Square first, then forced visits.
