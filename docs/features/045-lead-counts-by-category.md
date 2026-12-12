# 045 Lead counts by category
2026-12-12
What was made: counts per category on both sides.
Client (/dashboard): a tile for All categories and one per niche the user chose, each with its lead count (large number, name under it). Tapping a tile filters the feed (`?cat=`); it combines with the Hot, Warm, Cold chips (`?temp=`). The chips now show counts too. Tile counts follow the chosen freshness chip; chip counts follow the chosen category. Niches with no leads stay visible, dimmed, with 0. Feed query limit raised from 300 to 1000 so counts are not cut off.
Admin (/admin): 'Leads by category' card above Research: total stored with hot, warm and cold, then one row per category with a split bar and exact counts. Table on wide screens, stacked rows on phones. Counts come from the SQL function `lead_counts_by_niche()` (service role only), which labels by age like the feed (hot to 7 days, warm 8 to 14, cold 15 and over). It counts stored rows, so cold leads under score 50 that the feed hides are counted here.
Files: app/admin/lead-counts.tsx, app/admin/page.tsx, app/admin/admin.css, app/dashboard/page.tsx, components/lead-feed.css, supabase/migrations/20261212120000_lead_counts_by_niche.sql (applied to the project).
Checked: tsc clean; both layouts checked in a browser at 390 and 1000 px wide with sample numbers. Not run on the live pages.
Owner must do: open /dashboard and /admin after the Vercel build and report what the counts show.
