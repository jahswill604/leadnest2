-- Feature 056: remove every old X query (loose keywords and the 053 three-part quoted queries) and restart seeding from the new plan.
-- Applied by hand on 2026-12-12 through the Supabase connector; kept here so the repo matches the database.
delete from sources where platform = 'x' and kind in ('query', 'query_old');
update sources set leads_found = 0 where url = 'x:seed2:cursor'; -- the engine reseeds the whole new plan from this cursor
