-- Feature 109b (Handoff 108, chunk 2): the person's OWN city or area.
--
-- profiles.city is NOT the person's own city. The dashboard filters leads with .eq('city', profiles.city), so it must stay
-- 'Port Harcourt' (the one city LeadNest covers). If a person typed "Lagos" there, their feed would go empty.
-- The "city or area" answer from onboarding is saved in its own column, business_area.
--
-- This replaces the finished-onboarding check of 20261215050000 so it asks for business_area instead of city.
alter table public.profiles
  add column if not exists business_area text;

alter table public.profiles drop constraint if exists profiles_details_length_check;
alter table public.profiles
  add constraint profiles_details_length_check check (
    char_length(coalesce(full_name, '')) <= 120
    and char_length(coalesce(business_name, '')) <= 120
    and char_length(coalesce(business_area, '')) <= 120
    and char_length(coalesce(city, '')) <= 120
    and char_length(coalesce(phone, '')) <= 30
    and char_length(coalesce(instagram_url, '')) <= 300
    and char_length(coalesce(x_url, '')) <= 300
    and char_length(coalesce(facebook_url, '')) <= 300
    and char_length(coalesce(tiktok_url, '')) <= 300
    and char_length(coalesce(website_url, '')) <= 300
  );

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
      and coalesce(array_length(niches, 1), 0) between 1 and 3
    )
  );
