# 084c. Search button and daily tick (2026-12-14)

- /admin has a "Search engine" box: Run search now, Switch ON/OFF (OFF by default), spent today, pot, cap, rest time, totals.
- ON: each heartbeat (`/api/engine/run`, every 30 minutes) runs one short search step. A lock stops two steps running together.
- Own credit meter `credit_days.source = 'search'` (migration applied), so it no longer uses X's 50 a day.
- Fixes: post date read from the address (TikTok, X, LinkedIn, Instagram, Threads); undated posts go to Unclear;
  rest only after a whole round with nothing new; a single search slot goes to a winner; spend booked after every search;
  deep search asks for the past 3 days; 4 failing tests fixed.
