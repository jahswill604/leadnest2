-- Feature 110a (Business plan, chunk 1 of 4): the database.
--
-- Plans now: free (1 niche), pro (up to 3), business (any number).
-- The owner account keeps its "super power": plan = 'pro' with NO end date (set by hand) still means any number.
--
-- What changes:
--  1. profiles.plan accepts 'business'.
--  2. The finish rule (step 5) allows more than 3 niches for Business and for the owner. Free and Pro still need 1 to 3.
--     (The check uses no clock on purpose, so an old row never fails when it is saved again.)
--  3. The trigger: Business has no niche cap; Business that has ended counts as free; the server setting Business counts
--     as the person's plan choice. The browser still can never set a plan, its dates, the trial dates or the choice.
--  4. start_trial refuses a person who is already on Business.
--
-- Safe to apply before the app code: nobody has Business yet, and the finish rule only gets wider.

alter table public.profiles drop constraint if exists profiles_plan_check;
alter table public.profiles
  add constraint profiles_plan_check check (plan in ('free', 'pro', 'business'));

alter table public.profiles drop constraint if exists profiles_finished_needs_details_check;
alter table public.profiles
  add constraint profiles_finished_needs_details_check check (
    onboarding_step < 5
    or (
      char_length(btrim(coalesce(full_name, ''))) > 0
      and char_length(btrim(coalesce(business_name, ''))) > 0
      and char_length(btrim(coalesce(business_area, ''))) > 0
      and char_length(btrim(coalesce(phone, ''))) > 0
      and (
        char_length(btrim(coalesce(instagram_url, ''))) > 0
        or char_length(btrim(coalesce(x_url, ''))) > 0
        or char_length(btrim(coalesce(facebook_url, ''))) > 0
        or char_length(btrim(coalesce(tiktok_url, ''))) > 0
        or char_length(btrim(coalesce(website_url, ''))) > 0
      )
      and plan_chosen_at is not null
      and (
        coalesce(array_length(niches, 1), 0) between 1 and 3
        or (
          coalesce(array_length(niches, 1), 0) >= 1
          and (plan = 'business' or (plan = 'pro' and plan_expires_at is null))
        )
      )
    )
  );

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
  v_saved_trial_start timestamptz;
  v_saved_chosen timestamptz;
  v_plan text;
  v_expires timestamptz;
  v_limit integer;
begin
  select p.plan, p.plan_expires_at, p.trial_ends_at, p.trial_started_at, p.plan_chosen_at
    into v_saved_plan, v_saved_expires, v_saved_trial, v_saved_trial_start, v_saved_chosen
    from public.profiles p where p.user_id = new.user_id;
  v_exists := found;

  if current_user in ('authenticated', 'anon') then
    if tg_op = 'INSERT' then
      if v_exists then
        new.plan := v_saved_plan;
        new.plan_expires_at := v_saved_expires;
        new.trial_ends_at := v_saved_trial;
        new.trial_started_at := v_saved_trial_start;
        new.plan_chosen_at := v_saved_chosen;
      else
        new.plan := 'free';
        new.plan_expires_at := null;
        new.trial_ends_at := null;
        new.trial_started_at := null;
        new.plan_chosen_at := null;
      end if;
    else
      new.plan := old.plan;
      new.plan_expires_at := old.plan_expires_at;
      new.trial_ends_at := old.trial_ends_at;
      new.trial_started_at := old.trial_started_at;
      new.plan_chosen_at := old.plan_chosen_at;
    end if;
  else
    -- Server side (service role): setting Pro or Business counts as the person's choice.
    if new.plan in ('pro', 'business') and new.plan_chosen_at is null then
      new.plan_chosen_at := now();
    end if;
  end if;

  v_plan := new.plan;
  v_expires := new.plan_expires_at;
  if tg_op = 'INSERT' and v_exists then
    v_plan := v_saved_plan;
    v_expires := v_saved_expires;
  end if;

  -- Pro or Business that has ended counts as free.
  if v_plan in ('pro', 'business') and v_expires is not null and v_expires < now() then
    v_plan := 'free';
  end if;

  if v_plan = 'business' then
    v_limit := null;          -- Business: any number
  elsif v_plan = 'pro' and v_expires is null then
    v_limit := null;          -- set by hand (the owner): any number
  elsif v_plan = 'pro' then
    v_limit := 3;             -- trial or paid Pro: at most 3
  else
    v_limit := 1;             -- free, no choice yet, or ended
  end if;

  -- Existing accounts with more niches keep what they have until they change their niches.
  if v_limit is not null
     and coalesce(array_length(new.niches, 1), 0) > v_limit
     and (tg_op = 'INSERT' or new.niches is distinct from old.niches) then
    if v_limit = 1 then
      raise exception 'Free accounts follow 1 niche. Upgrade to Pro for up to 3, or Business for any number.'
        using errcode = 'check_violation';
    else
      raise exception 'Pro follows up to % niches. Upgrade to Business for any number.', v_limit
        using errcode = 'check_violation';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_enforce_plan on public.profiles;
create trigger profiles_enforce_plan
  before insert or update on public.profiles
  for each row execute function public.profiles_enforce_plan();

-- start_trial: same as before, but a person already on Business is refused too. Grants are kept by create or replace.
create or replace function public.start_trial(p_user_id text)
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.profiles%rowtype;
  v_ends timestamptz;
begin
  if p_user_id is null or btrim(p_user_id) = '' then
    raise exception 'A user id is needed.' using errcode = 'invalid_parameter_value';
  end if;

  insert into public.profiles (user_id) values (p_user_id) on conflict (user_id) do nothing;

  select * into v_row from public.profiles where user_id = p_user_id for update;

  if v_row.trial_started_at is not null or v_row.trial_ends_at is not null then
    raise exception 'This account has already used its free trial.' using errcode = 'check_violation';
  end if;

  if v_row.plan in ('pro', 'business') and (v_row.plan_expires_at is null or v_row.plan_expires_at > now()) then
    raise exception 'This account is already on a paid plan.' using errcode = 'check_violation';
  end if;

  v_ends := now() + interval '14 days';

  update public.profiles
     set plan = 'pro',
         trial_started_at = now(),
         trial_ends_at = v_ends,
         plan_expires_at = v_ends,
         plan_chosen_at = now(),
         updated_at = now()
   where user_id = p_user_id;

  return v_ends;
end;
$$;
