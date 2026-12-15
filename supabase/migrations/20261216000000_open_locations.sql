-- Feature 111 (Handoff 118): open places. Only places listed in open_locations can be chosen by users.
--
-- profiles.city is NOT changed. It is the lead filter city and stays 'Port Harcourt' for everyone (see 20261215060000_profile_own_area.sql).
-- The person's own state and city go in two NEW columns: business_state and business_city. business_area stays the neighbourhood text (for example GRA).
--
-- To open a new city later, run one line in the Supabase SQL editor, for example:
--   insert into public.open_locations (state, city) values ('Lagos', 'Ikeja');
-- No code change is needed: the dropdowns read this table.

create table if not exists public.open_locations (
  state text not null,
  city text not null,
  created_at timestamptz not null default now(),
  primary key (state, city),
  constraint open_locations_state_len check (char_length(btrim(state)) between 2 and 60),
  constraint open_locations_city_len check (char_length(btrim(city)) between 2 and 120)
);

alter table public.open_locations enable row level security;

-- Everyone may read the list (it is only place names). Nobody can write from the browser: no insert, update or delete policy exists.
drop policy if exists open_locations_read on public.open_locations;
create policy open_locations_read on public.open_locations for select using (true);

insert into public.open_locations (state, city) values ('Rivers', 'Port Harcourt') on conflict do nothing;

alter table public.profiles
  add column if not exists business_state text,
  add column if not exists business_city text;

alter table public.profiles drop constraint if exists profiles_location_length_check;
alter table public.profiles
  add constraint profiles_location_length_check check (
    char_length(coalesce(business_state, '')) <= 60
    and char_length(coalesce(business_city, '')) <= 120
  );

-- The database check: a state and city can only be saved if the pair is in open_locations.
-- The server using the service key (the owner account) and migrations may save any place. The browser never can.
-- Rows whose state and city did not change are never re-checked, so other updates (plan, niches) are never blocked by this.
create or replace function public.profiles_check_location()
returns trigger
language plpgsql
as $$
begin
  if new.business_state is null and new.business_city is null then
    return new;
  end if;
  if tg_op = 'UPDATE'
     and new.business_state is not distinct from old.business_state
     and new.business_city is not distinct from old.business_city then
    return new;
  end if;
  if coalesce(auth.role(), '') = 'service_role' or current_user in ('postgres', 'supabase_admin') then
    return new;
  end if;
  if not exists (
    select 1 from public.open_locations o
    where o.state = new.business_state and o.city = new.business_city
  ) then
    raise exception 'That state or city is not open yet' using errcode = '23514';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_check_location on public.profiles;
create trigger profiles_check_location
  before insert or update on public.profiles
  for each row execute function public.profiles_check_location();

-- Everyone who is already in is in Port Harcourt (profiles.city is Port Harcourt), so they are filled in once.
update public.profiles
  set business_state = 'Rivers', business_city = 'Port Harcourt'
  where business_state is null and business_city is null and city = 'Port Harcourt';
