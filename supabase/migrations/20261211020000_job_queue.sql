-- Feature 027: job queue, source list, rejected log and pause control.
-- All four tables: RLS on, NO policies (service role only).

create table if not exists public.engine_control (
  id int primary key default 1 check (id = 1),
  paused boolean not null default false,
  pause_reason text,
  paused_at timestamptz,
  updated_at timestamptz not null default now()
);
insert into public.engine_control (id) values (1) on conflict do nothing;

create table if not exists public.scrape_jobs (
  id uuid primary key default gen_random_uuid(),
  niche text not null,
  batch text not null check (batch in ('social', 'websites')),
  status text not null default 'waiting'
    check (status in ('waiting', 'running', 'paused', 'done', 'stopped', 'failed')),
  cursor jsonb not null default '{}'::jsonb,
  checked int not null default 0,
  saved int not null default 0,
  rejected int not null default 0,
  credits_used int not null default 0,
  error text,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz,
  updated_at timestamptz not null default now()
);
create index if not exists scrape_jobs_status_idx on public.scrape_jobs (status, created_at);

create table if not exists public.sources (
  id uuid primary key default gen_random_uuid(),
  url text not null unique,
  platform text not null,
  kind text not null check (kind in ('social', 'website')),
  niche text,
  leads_found int not null default 0,
  last_checked_at timestamptz,
  added_at timestamptz not null default now()
);
create index if not exists sources_priority_idx on public.sources (kind, leads_found desc);

create table if not exists public.rejected_items (
  id uuid primary key default gen_random_uuid(),
  url text not null,
  reason text not null,
  job_id uuid references public.scrape_jobs (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists rejected_items_url_idx on public.rejected_items (url);

alter table public.engine_control enable row level security;
alter table public.scrape_jobs enable row level security;
alter table public.sources enable row level security;
alter table public.rejected_items enable row level security;
