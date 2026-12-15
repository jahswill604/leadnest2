-- Onboarding: the area is now optional. Same finish rule as before, without business_area.
alter table public.profiles drop constraint if exists profiles_finished_needs_details_check;
alter table public.profiles
  add constraint profiles_finished_needs_details_check check (
    onboarding_step < 5
    or (
      char_length(btrim(coalesce(full_name, ''))) > 0
      and char_length(btrim(coalesce(business_name, ''))) > 0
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
