-- Feature 109a (Handoff 108, chunk 1): database for the new onboarding and the chosen plan.
--
-- The owner's rules:
--  * Nobody gets a trial by default any more. EVERY account (new or old) must choose "14-day free trial" or "Pro" before using the app.
--  * The trial starts only when the person chooses it. The start and end come from the server clock (now()), never from the phone.
--  * One trial per account, ever.
--  * Pro is granted only by the server (Paystack webhook) or by hand. The browser can never set a plan, a plan date or a trial date.
--  * Name and all the other details are required. Finishing onboarding (step 5) is refused by the database if something is missing.
--  * Up to 3 niches (the owner account, Pro with no end date, keeps "any number").
--  * The onboarding step is saved so a person who leaves comes back to the same step.
--
-- This REPLACES the automatic trial of feature 108 (the trigger used to start a trial on every new profile).
-- Do NOT apply this migration before the app code of chunks 2 to 4 is deployed: until then a new person would have
-- no plan and the old onboarding screen would not know how to start a trial.

alter table public.profiles
  add column if not exists full_name text,
  add column if not exists phone text,
  add column if not exists instagram_url text,
  add column if not exists x_url text,
  add column if not exists facebook_url text,
  add column if not exists tiktok_url text,
  add column if not exists website_url text,
  add column if not exists onboarding_step smallint not null default 1,
  add column if not exists plan_chosen_at timestamptz,
  add column if not exists trial_started_at timestamptz;

-- onboarding_step: 1 name, 2 about you, 3 choose plan, 4 choose niches, 5 finished.
alter table public.profiles drop constraint if exists profiles_onboarding_step_check;
alter table public.profiles
  add constraint profiles_onboarding_step_check check (onboarding_step between 1 and 5);

-- Sensible lengths so nobody can store a huge string.
alter table public.profiles drop constraint if exists profiles_details_length_check;
alter table public.profiles
  add constraint profiles_details_length_check check (
    char_length(coalesce(full_name, '')) <= 120
    and char_length(coalesce(business_name, '')) <= 120
    and char_length(coalesce(city, '')) <= 120
    and char_length(coalesce(phone, '')) <= 30
    and char_length(coalesce(instagram_url, '')) <= 300
    and char_length(coalesce(x_url, '')) <= 300
    and char_length(coalesce(facebook_url, '')) <= 300
    and char_length(coalesce(tiktok_url, '')) <= 300
    and char_length(coalesce(website_url, '')) <= 300
  );

-- Step 5 (finished) needs everything: name, business name, city, phone or WhatsApp, at least one social link or website,
-- a chosen plan, and 1 to 3 niches. Existing rows are at step 1, so they pass; they are sent through onboarding once.
alter table public.profiles drop constraint if exists profiles_finished_needs_details_check;
alter table public.profiles
  add constraint profiles_finished_needs_details_check check (
    onboarding_step < 5
    or (
      char_length(btrim(coalesce(full_name, ''))) > 0
      and char_length(btrim(coalesce(business_name, ''))) > 0
      and char_length(btrim(coalesce(city, ''))) > 0
      and char_length(btrim(coalesce(phone, ''))) > 0
      and (
        char_length(btrim(coalesce(instagram_url, ''))) > 0
        or char_length(btrim(coalesce(x_url, ''))) > 0
        or char_length(btrim(coalesce(facebook_url, ''))) > 0
        or char_length(btrim(coalesce(tiktok_url, ''))) > 0
        or char_length(btrim(coalesce(website_url, ''))) > 0
      )
      and plan_chosen_at is not null
      and coalesce(array_length(niches, 1), 0) between 1 and 3
    )
  );

-- Backfill. Accounts that already have Pro (a trial from feature 108, a paid Pro, or the owner set by hand) have already chosen.
-- A trial from feature 108 counts as the one trial that account gets: its start is its end minus 14 days.
-- Free accounts keep plan_chosen_at empty, so the app blocks them with the plan choice when they next open it.
update public.profiles
   set trial_started_at = trial_ends_at - interval '14 days'
 where trial_ends_at is not null and trial_started_at is null;

update public.profiles
   set plan_chosen_at = coalesce(trial_started_at, updated_at, now())
 where plan = 'pro' and plan_chosen_at is null;

-- The trigger. Same niche-limit rules as feature 108, with three changes:
--  1. A brand new profile no longer starts a trial. It is Free with no dates until the person chooses.
--  2. The browser can never set plan_chosen_at or trial_started_at either (same pin as the plan and its dates).
--  3. When the server sets a Pro plan (Paystack webhook, the owner by hand) and no choice is saved yet, the choice is stamped now.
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
  -- The saved row, if there is one. An upsert on an existing row passes through the insert trigger first.
  select p.plan, p.plan_expires_at, p.trial_ends_at, p.trial_started_at, p.plan_chosen_at
    into v_saved_plan, v_saved_expires, v_saved_trial, v_saved_trial_start, v_saved_chosen
    from public.profiles p where p.user_id = new.user_id;
  v_exists := found;

  -- Signed-in users (the browser and server actions) can never set or change their plan, its dates, the trial dates or the choice.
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
    -- Server side (service role): setting Pro counts as the person's choice.
    if new.plan = 'pro' and new.plan_chosen_at is null then
      new.plan_chosen_at := now();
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
    v_limit := 3;             -- trial or paid Pro: at most 3
  else
    v_limit := 1;             -- free, no choice yet, or ended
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

drop trigger if exists profiles_enforce_plan on public.profiles;
create trigger profiles_enforce_plan
  before insert or update on public.profiles
  for each row execute function public.profiles_enforce_plan();

-- start_trial: the ONLY way a trial begins. Called by the server (service role) when the person taps the free trial.
-- It uses the database clock, refuses a second trial, and refuses a person who is already on Pro.
-- Returns the trial end date.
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

  if v_row.plan = 'pro' and (v_row.plan_expires_at is null or v_row.plan_expires_at > now()) then
    raise exception 'This account is already on Pro.' using errcode = 'check_violation';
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

revoke all on function public.start_trial(text) from public, anon, authenticated;
grant execute on function public.start_trial(text) to service_role;
