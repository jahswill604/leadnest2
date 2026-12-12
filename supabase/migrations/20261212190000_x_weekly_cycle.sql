-- Feature 060: X weekly query cycle. Query states live on `sources`; the cycle's own state is one row in `x_cycle`.
-- APPLIED 2026-12-12 through the Supabase connector (migration name `x_weekly_cycle`), adjusted to the live schema:
-- `sources.status` already existed (NOT NULL default 'active', from the live-only migration `query_lifecycle_and_sites`, which also added
-- `tries`, `misses`, `origin`, `retired_at`), so the check constraint now allows the old values AND the new ones.
-- status: trial (fewer than 3 tries, nothing found), winner (found a lead), retired (3 empty tries, kept so it is never generated again),
-- legacy (queries from the older seeded plan that never found a lead; kept, no longer run). Old values active, candidate, dead stay allowed.
alter table public.sources add column if not exists tries int not null default 0;
alter table public.sources add column if not exists last_found_at timestamptz;
alter table public.sources add column if not exists generated_at timestamptz;
alter table public.sources drop constraint if exists sources_status_check;
alter table public.sources add constraint sources_status_check check (status = any (array['active','trial','winner','retired','candidate','dead','legacy']));
create index if not exists sources_x_status_idx on public.sources (status, last_found_at desc nulls last) where platform = 'x' and kind = 'query';

-- One-off backfill of X queries still 'active'. Queries that already found a lead are winners. The short ask phrases (niche 'Ask phrases')
-- start as trials. Every other never-productive seeded query becomes dormant (legacy), not deleted.
-- Result on 2026-12-12: 18 winner, 634 trial, 6743 legacy.
update public.sources set status = 'winner', last_found_at = last_checked_at
  where platform = 'x' and kind = 'query' and status = 'active' and leads_found > 0;
update public.sources set status = 'trial', generated_at = now()
  where platform = 'x' and kind = 'query' and status = 'active' and niche = 'Ask phrases';
update public.sources set status = 'legacy'
  where platform = 'x' and kind = 'query' and status = 'active';

create table if not exists public.x_cycle (
  id int primary key default 1 check (id = 1),
  enabled boolean not null default false,      -- weekly automatic cycle (off until the owner switches it on)
  phase text not null default 'idle' check (phase in ('idle','running')),
  target int not null default 20,              -- new queries per niche in the cycle that is running
  todo text[] not null default '{}',           -- niches still to generate
  examples jsonb,                              -- research notes gathered at the start of a cycle
  added int not null default 0,                -- queries added in the cycle that is running
  started_at timestamptz,
  last_run_at timestamptz,                     -- when the last cycle finished (drives the 7 day rule)
  note text,
  updated_at timestamptz not null default now()
);
insert into public.x_cycle (id) values (1) on conflict do nothing;
alter table public.x_cycle enable row level security; -- no policies: service role only
