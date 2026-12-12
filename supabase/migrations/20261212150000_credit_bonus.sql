-- Feature 055: extra credits the owner adds for one day. Total for the day = allowance + bonus.
-- Unused bonus is carried into the next day's allowance when carry_bonus is true (owner can switch it off).
alter table public.credit_allowance add column if not exists bonus integer not null default 0;
alter table public.credit_allowance add column if not exists carry_bonus boolean not null default true;

create or replace function public.add_bonus(p_day date, p_n integer)
returns integer
language sql
security definer
set search_path = public
as $$
  update public.credit_allowance set bonus = greatest(0, bonus + p_n) where day = p_day returning bonus;
$$;
revoke all on function public.add_bonus(date, integer) from public, anon, authenticated;
grant execute on function public.add_bonus(date, integer) to service_role;
