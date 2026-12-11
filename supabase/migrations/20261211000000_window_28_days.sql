-- Chunk 14b: freshness is 28 days and cold leads are never shown (owner decisions, 2026-12-11).
-- Run this once in the Supabase SQL editor (the AI has no Supabase tool in this session).

-- profiles.window_days: allow up to 28 and default to 28.
alter table public.profiles drop constraint if exists profiles_window_days_check;
alter table public.profiles
  add constraint profiles_window_days_check check (window_days between 1 and 28);
alter table public.profiles alter column window_days set default 28;

-- leads read policy: last 28 days only, and never cold leads.
drop policy if exists "leads_read_fresh" on public.leads;
create policy "leads_read_fresh" on public.leads
  for select to authenticated
  using (posted_at > now() - interval '28 days' and temperature in ('hot','warm'));
