-- Feature 108: every NEW account starts with a 14-day trial of Pro. No card needed.
-- profiles.trial_ends_at: when the trial ends (set once, by this trigger, never by the browser).
-- A trial is a Pro plan with an end date: plan = 'pro' and plan_expires_at = trial end. When it passes, effectivePlan() is 'free'
-- and the dashboard shows "Trial ended, pay to get new leads". Saved leads stay open.
-- Existing accounts are NOT changed by this migration.
-- Niche limits: Pro with an end date (trial or paid) = 3 niches. Pro with NO end date (the owner, set by hand) = any number. Free or ended = 1.
alter table public.profiles
  add column if not exists trial_ends_at timestamptz;

create or replace function public.profiles_enforce_plan()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_exists boolean := false;
  v_saved_plan text;
  v_saved_expires timestamptz;
  v_saved_trial timestamptz;
  v_plan text;
  v_expires timestamptz;
  v_limit integer;
begin
  -- The saved row, if there is one. An upsert on an existing row passes through the insert trigger first.
  select p.plan, p.plan_expires_at, p.trial_ends_at
    into v_saved_plan, v_saved_expires, v_saved_trial
    from public.profiles p where p.user_id = new.user_id;
  v_exists := found;

  -- Signed-in users (the browser and server actions) can never set or change their own plan, its end date or the trial date.
  if current_user in ('authenticated', 'anon') then
    if tg_op = 'INSERT' then
      if v_exists then
        new.plan := v_saved_plan;
        new.plan_expires_at := v_saved_expires;
        new.trial_ends_at := v_saved_trial;
      else
        -- A brand new profile: start the 14-day trial.
        new.plan := 'pro';
        new.plan_expires_at := now() + interval '14 days';
        new.trial_ends_at := new.plan_expires_at;
      end if;
    else
      new.plan := old.plan;
      new.plan_expires_at := old.plan_expires_at;
      new.trial_ends_at := old.trial_ends_at;
    end if;
  end if;

  v_plan := new.plan;
  v_expires := new.plan_expires_at;
  if tg_op = 'INSERT' and v_exists then
    v_plan := v_saved_plan;
    v_expires := v_saved_expires;
  end if;

  -- Pro that has ended counts as free.
  if v_plan = 'pro' and v_expires is not null and v_expires < now() then
    v_plan := 'free';
  end if;

  if v_plan = 'pro' and v_expires is null then
    v_limit := null;          -- set by hand (the owner): any number
  elsif v_plan = 'pro' then
    v_limit := 3;             -- trial or paid Pro
  else
    v_limit := 1;             -- free or ended
  end if;

  -- Existing accounts with more niches keep what they have until they change their niches.
  if v_limit is not null
     and coalesce(array_length(new.niches, 1), 0) > v_limit
     and (tg_op = 'INSERT' or new.niches is distinct from old.niches) then
    raise exception 'Your plan allows % niche(s). Pay for Pro to follow up to 3.', v_limit
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;
