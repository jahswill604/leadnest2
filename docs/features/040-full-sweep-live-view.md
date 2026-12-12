# 040 Full Market Square sweep and live view
2026-12-12
What was made: every listing read is kept in `market_listings` (new table, RLS on, never auto-deleted); matches still go to `leads`. Market Square ignores the daily allowance. Collapsible live activity, admin restyle, error screen.
Decisions: `leads` keeps its 28 day delete; the full copy lives in `market_listings`.
Not done: key count and credits left on /admin, cross-site duplicate merge, HANDOFF update.
Not run: tsc, next build, live test.
