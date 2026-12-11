-- Feature 027b: alert log for the owner. Service role only (RLS on, no policies).
create table if not exists public.engine_events (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('alarm', 'error_streak', 'owner_action', 'info')),
  message text not null,
  job_id uuid references public.scrape_jobs (id) on delete set null,
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists engine_events_open_idx on public.engine_events (resolved, created_at desc);
alter table public.engine_events enable row level security;
