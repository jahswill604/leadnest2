-- Feature 099a: people who tapped "Notify me" on Pro. One row per user.
create table if not exists public.pro_waitlist (
  user_id text primary key,
  email text,
  created_at timestamptz not null default now()
);

alter table public.pro_waitlist enable row level security;

drop policy if exists pro_waitlist_select_own on public.pro_waitlist;
create policy pro_waitlist_select_own on public.pro_waitlist
  for select to authenticated
  using (((select auth.jwt() ->> 'sub') = user_id));

drop policy if exists pro_waitlist_insert_own on public.pro_waitlist;
create policy pro_waitlist_insert_own on public.pro_waitlist
  for insert to authenticated
  with check (((select auth.jwt() ->> 'sub') = user_id));

drop policy if exists pro_waitlist_delete_own on public.pro_waitlist;
create policy pro_waitlist_delete_own on public.pro_waitlist
  for delete to authenticated
  using (((select auth.jwt() ->> 'sub') = user_id));
