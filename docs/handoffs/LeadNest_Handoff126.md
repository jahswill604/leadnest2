# LeadNest HANDOFF 126 (16 December 2026): job sources, addition to Handoff 125

Owner's addition. Planned only, not built. Read after Handoff 125.

## Requirement
- Use Firecrawl agentic search for jobs.
- Groq (dictated as "Grok"; confirm if xAI's Grok was meant) suggests job websites.
- A website that gives a good job is saved and reused next time, so it is not generated again.

## Design
1. Before a run, load saved sources for the niche and location from `job_sources`. Use these first.
2. If they give too few jobs, Groq suggests new sites and Firecrawl agentic search looks for more. Reuse the agent code in `lib/engine/agent*.ts`.
3. An AI-suggested site may not exist: open it before trusting it.
4. Save a site once it gives a job that passes screening. Store URL, niche, country, city, last checked, good-job count.
5. Saved sites are revisited for NEW job links. A site that gives nothing several times is rested, not deleted.
6. Agentic search costs more than normal search: cap it per run.

## Order
After chunk A (fix the Groq and retry failures), build this next, ahead of B to E. It is chunk F moved up.
