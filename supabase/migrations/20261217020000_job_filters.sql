-- Feature 116b: manual job search filters (level, job type). Additive only.
alter table public.job_runs
  add column if not exists level text not null default 'any' check (level in ('any','junior','senior')),
  add column if not exists job_type text not null default 'any' check (job_type in ('any','full_time','part_time','contract','internship'));

alter table public.job_listings
  add column if not exists job_type text check (job_type in ('full_time','part_time','contract','internship')),
  add column if not exists level text check (level in ('junior','senior','unclear')),
  add column if not exists flags text[] not null default '{}';

-- the public view lists columns when it is created, so it is created again to include the new ones
create or replace view public.job_listings_public with (security_invoker = true) as
  select * from public.job_listings
  where status = 'live' and posted_on between current_date - 14 and current_date;
