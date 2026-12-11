-- LeadNest initial schema (already applied to the Supabase project).
-- Kept here so the database can be recreated from the repo.

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.profiles (
  user_id text primary key,
  email text,
  niches text[] not null default '{}',
  city text not null default 'Port Harcourt',
  neighborhoods text[] not null default '{}',
  lead_type text not null default 'both' check (lead_type in ('looking','agent','both')),
  budget_min numeric,
  budget_max numeric,
  sells text,
  business_name text,
  temperature text not null default 'hot' check (temperature in ('hot','hot_warm','all')),
  window_days int not null default 14 check (window_days between 1 and 14),
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.alert_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references public.profiles(user_id) on delete cascade,
  channel text not null check (channel in ('email','whatsapp','telegram','push')),
  destination text,
  enabled boolean not null default true,
  min_score int not null default 80 check (min_score between 0 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, channel)
);

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  source text not null,
  source_url text not null,
  post_text text not null,
  poster text,
  contact text not null,
  niche text,
  area text,
  city text not null default 'Port Harcourt',
  budget text,
  urgency text,
  posted_at timestamptz not null,
  score int not null check (score between 0 and 100),
  temperature text not null check (temperature in ('hot','warm','cold')),
  fingerprint text not null,
  scraped_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (source_url),
  unique (fingerprint)
);

create index leads_posted_at_idx on public.leads (posted_at desc);
create index leads_niche_idx on public.leads (niche);
create index leads_temperature_idx on public.leads (temperature);

create table public.saved_leads (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references public.profiles(user_id) on delete cascade,
  lead_id uuid not null references public.leads(id) on delete cascade,
  status text not null default 'saved' check (status in ('saved','contacted','won','lost')),
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, lead_id)
);

create index saved_leads_user_idx on public.saved_leads (user_id);
create index saved_leads_lead_idx on public.saved_leads (lead_id);
create index alert_preferences_user_idx on public.alert_preferences (user_id);

create table public.scrape_runs (
  id uuid primary key default gen_random_uuid(),
  source text not null,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  checked int not null default 0,
  saved int not null default 0,
  rejected int not null default 0,
  duplicates int not null default 0,
  error text
);

create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger alert_preferences_set_updated_at before update on public.alert_preferences
  for each row execute function public.set_updated_at();
create trigger saved_leads_set_updated_at before update on public.saved_leads
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.alert_preferences enable row level security;
alter table public.leads enable row level security;
alter table public.saved_leads enable row level security;
alter table public.scrape_runs enable row level security;

-- The Clerk user id is the JWT "sub" claim.
create policy "profiles_select_own" on public.profiles
  for select to authenticated using ((select auth.jwt() ->> 'sub') = user_id);
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated with check ((select auth.jwt() ->> 'sub') = user_id);
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.jwt() ->> 'sub') = user_id)
  with check ((select auth.jwt() ->> 'sub') = user_id);

create policy "alerts_select_own" on public.alert_preferences
  for select to authenticated using ((select auth.jwt() ->> 'sub') = user_id);
create policy "alerts_insert_own" on public.alert_preferences
  for insert to authenticated with check ((select auth.jwt() ->> 'sub') = user_id);
create policy "alerts_update_own" on public.alert_preferences
  for update to authenticated
  using ((select auth.jwt() ->> 'sub') = user_id)
  with check ((select auth.jwt() ->> 'sub') = user_id);
create policy "alerts_delete_own" on public.alert_preferences
  for delete to authenticated using ((select auth.jwt() ->> 'sub') = user_id);

create policy "saved_select_own" on public.saved_leads
  for select to authenticated using ((select auth.jwt() ->> 'sub') = user_id);
create policy "saved_insert_own" on public.saved_leads
  for insert to authenticated with check ((select auth.jwt() ->> 'sub') = user_id);
create policy "saved_update_own" on public.saved_leads
  for update to authenticated
  using ((select auth.jwt() ->> 'sub') = user_id)
  with check ((select auth.jwt() ->> 'sub') = user_id);
create policy "saved_delete_own" on public.saved_leads
  for delete to authenticated using ((select auth.jwt() ->> 'sub') = user_id);

-- Signed-in users can read only leads from the last 14 days.
-- No write policies: only the server (service role) can write leads.
create policy "leads_read_fresh" on public.leads
  for select to authenticated
  using (posted_at > now() - interval '14 days');

-- scrape_runs has no policies on purpose: server only.
