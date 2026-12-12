# 063 and 064 Other platforms and AI-suggested sites
2026-12-12, commits e1df3a4, 4021b2b, 807d7b7
What was made: new job batch `web` (web-run.ts) that searches Reddit, Instagram, TikTok and Facebook with the X winners' ask phrases (other-search.ts, other-parse.ts, other-run.ts), then AI-suggested websites per niche (sites.ts, site-calc.ts). The AI writes more phrases like the winners when too few searches are due.
Files: lib/engine/other-search.ts, other-parse.ts, other-run.ts, sites.ts, site-calc.ts, web-run.ts, other-parse.test.ts, queue.ts (web job), firecrawl.ts (post exported).
What the user sees: nothing new on screen; the live log shows lines for reddit, instagram, tiktok, facebook and Sites.
Decisions: Facebook 30 credits per search, capped at 3 a day. Reddit and websites need a phone number; Facebook, Instagram, TikTok accept the profile link. Website post date is unknown, so the day found is used.
Database (no migration file): legacy X queries set to trial; about 39,000 more `"phrase" "city"` queries added; the list was copied to the four platforms.
Owner must do: check the Vercel build of 807d7b7, run research, send the live log.
Not checked: tsc, npm test, next build, a live run.
Next: 065.
