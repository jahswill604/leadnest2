# 082g. Open briefs: the agent goes wide and picks its own sites

Owner: the Firecrawl agent should be given a detailed but open instruction and left to search every platform (it even reached LinkedIn in the chat test), not a strict list of sites or `site:` steps.

- `lib/engine/agent-open.ts`: `buildOpenBrief` (Agent search box) and `buildOpenAllBrief` (all-niches round 1), plus shared parts. The "go wide, then deep" instruction names kinds of places as examples only (social, professional networks such as LinkedIn, video and photo sites, forums, classifieds, Q&A, marketplaces, blogs, comment sections, and "any other place, including ones not named here"). It has no site list, no Pass 1 platform rule, no `site:` searches. Kept: Port Harcourt and its place names, the 7 day rule, what is not a lead, return everything, the return format, never log in.
- `lib/engine/agent-followup.ts`: the follow-up brief is now open too, and reuses the shared parts.
- `deep-actions.ts`: all three starts use the open briefs.
- Left in place and now unused by the app: `buildBrief` and `buildAllNichesBrief` in `lib/engine/agent.ts` with their tests in `agent.test.ts`. Remove them later if the open briefs prove better.
- Tests: `agent-open.test.ts`, `agent-followup.test.ts`. NOT run by the author: tests, type check, Vercel build, a live app run. Whether open briefs find more than the old ones is not proven; the chat test used the old all-niches brief.
- Note: the search itself is done by Firecrawl's agent only; the app does no manual searching in these buttons.
