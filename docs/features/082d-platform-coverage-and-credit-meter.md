# 082d All-niches job: every platform group, live credit meter

Test page only. Nothing is saved.

- **Why the first run stayed on X, Facebook and Nairaland (cause not proven):** the brief said "cover every source" but gave a 200 credit budget and asked for 3 searches per niche, so the agent spent its credits on the sites that answer fastest. No trace of that run was read.
- **Brief changed:** Pass 1 (about 40% of the budget) must visit every platform group at least once with mixed-niche searches (X, Facebook, Instagram, TikTok, Reddit, Nairaland, Quora and Q&A, other forums, classifieds "wanted", blogs and comment sections). Pass 2 goes niche by niche. No more than a quarter of the effort on one platform. `buildAllNichesBrief` is now about 4,800 characters; the already-found list still fits under 10,000.
- **Live credit meter:** the screen shows "Credits used: N (this job: X of cap)" on every 4 second poll, taken from the job status. It can only be as fresh as Firecrawl reports it. If it stays at 0 until the job ends, Firecrawl does not report credits mid-run.
- **Usage events in the live feed:** `usage.recorded` events from the run trace now show as "Usage: {...}" lines with their raw fields, so the real field names can be read from the first run.
- Instagram, TikTok and Facebook are mostly behind logins; the agent never logs in, so few results from them is expected even when it searches them.
- Tests: 147 of 147 pass locally (Node 22). Type check shows only the old `business.test.ts` error. Build and live run not seen.
