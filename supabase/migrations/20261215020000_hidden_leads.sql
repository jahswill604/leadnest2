-- Feature 100: "Not relevant, hide this lead". One row per person and lead. Same row level security idea as saved_leads.
create table if not exists public.hidden_leads (
  user_id text not null,
  lead_id uuid not null references public.leads(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, lead_id)
);

alter table public.hidden_leads enable row level security;

drop policy if exists hidden_select_own on public.hidden_leads;
create policy hidden_select_own on public.hidden_leads
  for select to authenticated
  using (((select auth.jwt() ->> 'sub') = user_id));

drop policy if exists hidden_insert_own on public.hidden_leads;
create policy hidden_insert_own on public.hidden_leads
  for insert to authenticated
  with check (((select auth.jwt() ->> 'sub') = user_id));

drop policy if exists hidden_delete_own on public.hidden_leads;
create policy hidden_delete_own on public.hidden_leads
  for delete to authenticated
  using (((select auth.jwt() ->> 'sub') = user_id));
