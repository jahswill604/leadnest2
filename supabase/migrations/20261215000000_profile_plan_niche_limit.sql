-- Feature 085a: plans. Free accounts get 1 niche, pro accounts any number.
alter table public.profiles
  add column if not exists plan text not null default 'free';

alter table public.profiles
  drop constraint if exists profiles_plan_check;
alter table public.profiles
  add constraint profiles_plan_check check (plan in ('free', 'pro'));

create or replace function public.profiles_enforce_plan()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_plan text;
begin
  -- Signed-in users (the browser and server actions) can never set or change their own plan.
  if current_user in ('authenticated', 'anon') then
    if tg_op = 'INSERT' then
      new.plan := 'free';
    else
      new.plan := old.plan;
    end if;
  end if;

  -- An upsert on an existing row passes through the insert trigger first, so look up the saved plan.
  v_plan := new.plan;
  if tg_op = 'INSERT' then
    select p.plan into v_plan from public.profiles p where p.user_id = new.user_id;
    if not found then
      v_plan := new.plan;
    end if;
  end if;

  -- Free accounts: 1 niche. Existing accounts with more keep what they have until they change their niches.
  if v_plan = 'free'
     and coalesce(array_length(new.niches, 1), 0) > 1
     and (tg_op = 'INSERT' or new.niches is distinct from old.niches) then
    raise exception 'Free accounts can choose 1 niche. Upgrade to Pro for more.'
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_enforce_plan on public.profiles;
create trigger profiles_enforce_plan
  before insert or update on public.profiles
  for each row execute function public.profiles_enforce_plan();
