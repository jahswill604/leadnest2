-- Feature 105: Paystack Pro payments (test mode first).
-- profiles.plan_expires_at: when a paid Pro ends. NULL means no end date (the owner sets plan = 'pro' by hand).
alter table public.profiles
  add column if not exists plan_expires_at timestamptz;

-- One row per Paystack payment. The unique reference stops the same payment being applied twice.
-- Row level security is on with no policies, so only the server (service role) can read or write it.
create table if not exists public.payments (
  reference text primary key,
  user_id text not null,
  plan text not null,
  amount_kobo integer not null,
  currency text not null default 'NGN',
  status text not null default 'pending' check (status in ('pending', 'applied')),
  created_at timestamptz not null default now(),
  applied_at timestamptz
);
alter table public.payments enable row level security;

-- Same trigger as Feature 085a, with one change: a Pro account whose paid time has run out counts as Free for the niche limit.
create or replace function public.profiles_enforce_plan()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_plan text;
  v_expires timestamptz;
begin
  -- Signed-in users (the browser and server actions) can never set or change their own plan or its end date.
  if current_user in ('authenticated', 'anon') then
    if tg_op = 'INSERT' then
      new.plan := 'free';
      new.plan_expires_at := null;
    else
      new.plan := old.plan;
      new.plan_expires_at := old.plan_expires_at;
    end if;
  end if;

  -- An upsert on an existing row passes through the insert trigger first, so look up the saved plan.
  v_plan := new.plan;
  v_expires := new.plan_expires_at;
  if tg_op = 'INSERT' then
    select p.plan, p.plan_expires_at into v_plan, v_expires from public.profiles p where p.user_id = new.user_id;
    if not found then
      v_plan := new.plan;
      v_expires := new.plan_expires_at;
    end if;
  end if;

  -- Paid Pro that has ended counts as free.
  if v_plan = 'pro' and v_expires is not null and v_expires < now() then
    v_plan := 'free';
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
