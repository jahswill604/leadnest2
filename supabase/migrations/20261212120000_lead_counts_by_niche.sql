-- Feature 045: lead counts per category for /admin. Age decides the label, as in the feed (7 / 14 days).
create or replace function public.lead_counts_by_niche()
returns table(category text, city_name text, hot bigint, warm bigint, cold bigint, total bigint)
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(x.niche, 'Other') as category,
         x.city as city_name,
         count(*) filter (where x.label = 'hot') as hot,
         count(*) filter (where x.label = 'warm') as warm,
         count(*) filter (where x.label = 'cold') as cold,
         count(*) as total
  from (
    select niche, city,
           case
             when posted_at < now() - interval '15 days' then 'cold'
             when posted_at < now() - interval '8 days' then 'warm'
             when temperature = 'hot' then 'hot'
             else 'warm'
           end as label
    from public.leads
  ) x
  group by 1, 2
  order by total desc, category;
$$;

revoke all on function public.lead_counts_by_niche() from public, anon, authenticated;
grant execute on function public.lead_counts_by_niche() to service_role;
