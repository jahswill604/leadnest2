# 054 Admin Leads page: counts and filter by city
2026-12-12, commit b4f9d31
Why: the owner saw 26 leads on the user side and more on the admin side. Cause (checked in the database): 154 leads stored, 32 in Port Harcourt, 6 of those in category Other, so 26 shown. Since feature 038 the engine stores every city and the user feed shows only the user's city. The old admin header (049) ignored city and said 121 could be shown to users; the row label also defaulted a missing area to Port Harcourt.
What was made: `app/admin/leads/page.tsx` only. Header now gives stored in all cities, Port Harcourt, other cities, Port Harcourt shown to a Port Harcourt user (excludes category Other). New city chips with counts (Port Harcourt first, then the biggest cities, up to 8). Every row prints its real city and says why it is hidden from users (other city, or category Other). The search box keeps the city filter. Tallies are computed in code from `city, niche` of up to 10,000 rows.
Not changed: the user feed, the engine, the database.
Not done: `tsc`, `next build`, phone check. Vercel builds on push: confirm it is green.
Owner must do: open /admin/leads, check the header says about 154 stored / 32 Port Harcourt / 122 other cities / 26 shown (numbers move as the engine saves), tap a city chip.
Finding left for 056: the engine has saved no new Port Harcourt lead since 2026-12-11 and no lead from X search.
Next feature note number: 055.
