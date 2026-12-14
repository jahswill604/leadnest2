# 085. Clean admin page (2026-12-14)

- /admin: one button "Find leads now" (Market Square, X and web search), "Stop", and "Automatic: ON/OFF". Then numbers, live activity, alerts, leads by category.
- The old Research box and Search engine box are gone (the search button was locked while paused, so it looked broken).
- Add credits and Reset moved to Settings. Key box and job list removed from /admin (they are on API keys and Activity).

## 085b. Live activity fixes (2026-12-14)
- A post kept as Unclear is saved in `leads` and waits on the Unclear page. It never shows as "Saved". The live activity now has a "To check" chip for those lines (amber), next to Saved and Errors.
- The Now strip no longer says "Idle" while a step is writing lines: a line in the last 90 seconds counts as running ("Searching the web").
- Web search lines are labelled "Web search".
- Timer: `engine_tick` now also fires while Automatic is ON (migration `20261214220000_tick_when_automatic.sql`, applied). With every phrase used in the last 3 hours the step stops quietly, so the log stays calm; the 170 credit cap still applies.
