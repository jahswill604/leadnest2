-- Feature 039: live activity log shown on /admin. Service role only (RLS on, no policies). Rows are trimmed after 2 days.
create table if not exists public.engine_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  source text not null,
  message text not null
);
alter table public.engine_log enable row level security;
create index if not exists engine_log_at_idx on public.engine_log (at desc);
select cron.schedule('trim-engine-log', '15 0 * * *', $$delete from public.engine_log where at < now() - interval '2 days'$$);
