-- 002: BREAKING. Run ONLY after the dashboard and saved-leads code call the 001 functions
-- and are deployed. Until then, applying this blanks the live dashboard.
-- Server-side code using the service role key is unaffected (service_role bypasses RLS/grants).

begin;

drop policy if exists leads_read_fresh on public.leads;

-- Start from nothing for browser-facing roles, then grant back only per-user tables.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;

grant select, insert, update, delete on public.profiles          to authenticated;
grant select, insert, update, delete on public.saved_leads       to authenticated;
grant select, insert, update, delete on public.hidden_leads      to authenticated;
grant select, insert, update, delete on public.alert_preferences to authenticated;
grant select, insert, update, delete on public.pro_waitlist      to authenticated;
-- ASSUME owner_view_switches, payments, niche_catalog, open_locations are read only server-side.
-- If the browser/user token reads any of them, grant select back here.

commit;
