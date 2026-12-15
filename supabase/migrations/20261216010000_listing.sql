-- Feature 112 (Handoff 119): the owner decides which niches and cities the public sees.
--
-- niche_catalog: one row per niche the owner has listed, unlisted or ignored. The 9 first niches start as listed.
--   A niche the engine found that has NO row here is simply "not listed yet" (for example Other, HR & recruitment).
-- owner_view_switches: the owner's two switches for their own login (see every niche, see every city).
-- Both tables have row level security ON and NO policy, so only the server (service key) can read or write them.
-- The public city list is the table open_locations from feature 111.

create table if not exists public.niche_catalog (
  name text primary key,
  text text not null default '',
  icon text not null default 'briefcase',
  listed boolean not null default false,
  ignored boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint niche_catalog_name_len check (char_length(btrim(name)) between 2 and 60),
  constraint niche_catalog_text_len check (char_length(text) <= 200),
  constraint niche_catalog_not_both check (not (listed and ignored))
);
alter table public.niche_catalog enable row level security;

insert into public.niche_catalog (name, text, icon, listed) values
  ('Real estate', 'People looking to rent, buy or sell a home, land or shop.', 'home', true),
  ('Cars', 'Buyers and sellers of cars, plus people who need a driver or a mechanic.', 'car', true),
  ('Phones and electronics', 'Requests for phones, laptops, generators and repairs.', 'phone', true),
  ('Fashion', 'Tailors, outfits, shoes and bags that people ask for.', 'bag', true),
  ('Home services', 'Plumbers, cleaners, electricians and other repairs.', 'wrench', true),
  ('Events', 'Venues, caterers, photographers, decorators and MCs.', 'calendar', true),
  ('Jobs and hiring', 'People hiring staff or offering skills in Port Harcourt.', 'briefcase', true),
  ('Business services', 'Printing, logistics, design, accounting and similar needs.', 'building', true),
  ('Food and catering', 'Orders for meals, small chops, cakes and party food.', 'utensils', true)
on conflict (name) do nothing;

create table if not exists public.owner_view_switches (
  user_id text primary key,
  see_all_niches boolean not null default false,
  see_all_places boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.owner_view_switches enable row level security;

-- Counts for the owner's Listing page. Server only (service key).
create or replace function public.listing_niche_counts()
returns table (niche text, leads bigint, hot_warm bigint, last_found timestamptz)
language sql
security definer
set search_path = public
as $$
  select l.niche, count(*)::bigint, (count(*) filter (where l.temperature in ('hot', 'warm')))::bigint, max(l.created_at)
  from public.leads l
  where l.niche is not null and btrim(l.niche) <> ''
  group by l.niche
$$;

create or replace function public.listing_city_counts()
returns table (city text, leads bigint, hot_warm bigint, last_found timestamptz)
language sql
security definer
set search_path = public
as $$
  select l.city, count(*)::bigint, (count(*) filter (where l.temperature in ('hot', 'warm')))::bigint, max(l.created_at)
  from public.leads l
  where l.city is not null and btrim(l.city) <> ''
  group by l.city
$$;

revoke all on function public.listing_niche_counts() from public, anon, authenticated;
revoke all on function public.listing_city_counts() from public, anon, authenticated;
grant execute on function public.listing_niche_counts() to service_role;
grant execute on function public.listing_city_counts() to service_role;
