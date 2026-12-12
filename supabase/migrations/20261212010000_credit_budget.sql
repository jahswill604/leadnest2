-- Feature 034: daily credit budget. credit_days = credits spent per UTC day and source.
-- credit_allowance = the day's allowance, worked out once per day from the keys' real balances.
create table if not exists public.credit_days (
  day date not null,
  source text not null check (source in ('websites','social')),
  credits int not null default 0,
  primary key (day, source)
);
create table if not exists public.credit_allowance (
  day date primary key,
  allowance int not null,
  detail jsonb,
  computed_at timestamptz not null default now()
);
alter table public.credit_days enable row level security;
alter table public.credit_allowance enable row level security; -- no policies: service role only
create or replace function public.add_credits(p_day date, p_source text, p_n int)
returns void language sql set search_path = public as $$
  insert into public.credit_days(day, source, credits) values (p_day, p_source, p_n)
  on conflict (day, source) do update set credits = public.credit_days.credits + excluded.credits;
$$;
revoke all on function public.add_credits(date, text, int) from public, anon, authenticated;
grant execute on function public.add_credits(date, text, int) to service_role;
