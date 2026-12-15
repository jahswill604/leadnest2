-- Feature 113: job listings. Server only (service key): row level security ON, no policy.

create table if not exists public.job_runs (
  id uuid primary key default gen_random_uuid(),
  niche_focus text,                      -- null = search every niche
  country text not null,
  state text,
  city text,
  include_remote boolean not null default false,
  status text not null default 'queued' check (status in ('queued','running','stopped','done','failed')),
  created_at timestamptz not null default now(),
  finished_at timestamptz
);

create table if not exists public.job_run_niches (
  run_id uuid not null references public.job_runs(id) on delete cascade,
  niche text not null,
  status text not null default 'queued' check (status in ('queued','running','stopped','done','failed')),
  saved int not null default 0,
  to_check int not null default 0,
  skipped int not null default 0,
  error text,
  primary key (run_id, niche)
);

create table if not exists public.job_listings (
  id uuid primary key default gen_random_uuid(),
  run_id uuid references public.job_runs(id) on delete set null,
  fingerprint text not null unique,      -- stops the same job being saved twice
  niche text not null,
  title text not null,
  employer_name text,
  posted_by text,                        -- who published it (may be a consultancy)
  employer_type text not null default 'unclear' check (employer_type in ('employer','consultancy','unclear')),
  country text,
  state text,
  city text,
  is_remote boolean not null default false,
  posted_on date,
  listing_url text not null,
  apply_url text,
  description text not null default '',
  responsibilities text[] not null default '{}',
  requirements text[] not null default '{}',
  phone text,
  phone_source_url text,
  status text not null default 'review' check (status in ('live','review','rejected','closed')),
  reason text,
  checked_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  -- a job can only go live with a named real employer and a posting date
  constraint job_live_rules check (
    status <> 'live' or (employer_type = 'employer' and employer_name is not null and posted_on is not null)
  ),
  -- never store a phone number without the page it came from
  constraint job_phone_source check (phone is null or phone_source_url is not null)
);

create index if not exists job_listings_live_idx on public.job_listings (posted_on desc) where status = 'live';

alter table public.job_runs enable row level security;
alter table public.job_run_niches enable row level security;
alter table public.job_listings enable row level security;

-- The app must read jobs from this view: it drops anything older than 14 days by itself.
create or replace view public.job_listings_public with (security_invoker = true) as
  select * from public.job_listings
  where status = 'live' and posted_on between current_date - 14 and current_date;

revoke all on public.job_runs, public.job_run_niches, public.job_listings, public.job_listings_public from anon, authenticated;
