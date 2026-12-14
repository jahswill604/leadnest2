# 082p: wait and retry on Firecrawl's per-minute limit (14 December 2026)

## Why
Owner's all-niches press ran round 1 (1m09s, 4 found, 1 credit), then the log said "Firecrawl per-minute limit on 3 key(s), try again shortly. Stopped because of the problem above." Round 2 never started. The message comes from the start step (`startAgent`, via `startAllNichesAction`); the screen treated any start failure as the end of the press.

## Built
- `app/admin/test-niches/deep.tsx`: if a round fails to start and the message mentions the per-minute limit ("per-minute", "try again shortly" or "rate limit"), the screen logs "Waiting 60 seconds, then trying again (try N of 3)", waits 60 seconds, and starts the round again. Up to 3 tries per round. Other start errors still end the press, as before.
- `POLL_MS` 4,000 to 10,000. Each status check asks Firecrawl (the trace and the job status, and the job status may ask more than one key), so checking every 4 seconds may be what used up the limit. This is a guess, not proven.

## NOT done / not run
- Tests, `tsc`, Vercel build and a live run were NOT run (no network in the session that wrote this; the change was pushed through the GitHub connector).
- `agentStatus` in `lib/engine/agent.ts` still asks each key in turn until one knows the job. If the limit still hits, remember which key started the job and ask only that key.
- If after 3 waits the limit is still there, the press ends with the Firecrawl message as before.

## Next (owner agreed the order)
1. Check that round 2 and round 3 now start (read the log for "Waiting 60 seconds").
2. Market Square first on the must-visit list; the app opens the open sites itself (Nairaland, Jiji, PropertyPro, Nigeria Property Centre, PrivateProperty, Jobberman, Vconnect, Market Square).
3. Small jobs of 3 or 4 places each, then one push for the places still missed. Measure all three prompts against the 10,000 character limit first.
