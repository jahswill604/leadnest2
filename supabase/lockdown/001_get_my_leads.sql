-- 001: ADDITIVE. Safe to run before any app change. Does not alter existing access.
-- v2: built to match the app's current screen rules exactly (lib/plans.ts, lib/feed-scope.ts), so nobody's
-- access changes except that the bypass closes:
--   * Pro/Business whose end date has passed (including ended trials) get NO leads (same as proEnded()).
--   * Legacy Free accounts keep access, limited to their plan's niche cap (free 1, Pro with end date 3, Business / owner any).
--   * City must be the person's own city or business_city (or the owner's "see all places" switch).
--   * Contact stays visible (the app shows it today). To withhold it for Free, null it when v_cap = 1 below.

create index if not exists leads_city_posted_idx on public.leads (city, posted_at desc);
create index if not exists leads_niche_posted_idx on public.leads (niche, posted_at desc);

create or replace function public.get_my_leads(
  p_city text default null,
  p_niches text[] default null,
  p_limit int default 1000
)
returns table (
  id uuid, source text, source_url text, post_text text, poster text,
  contact text, niche text, area text, budget text, urgency text,
  posted_at timestamptz, score int, temperature text, city text
)
language plpgsql
stable
security definer
set search_path = ''
as $fn$
#variable_conflict use_column
declare
  v_uid text := auth.jwt() ->> 'sub';
  v_prof public.profiles%rowtype;
  v_all_niches boolean := false;
  v_all_places boolean := false;
  v_cap int;
  v_niches text[];
  v_want text[];
  v_city text;
begin
  if v_uid is null then return; end if;

  select * into v_prof from public.profiles pr where pr.user_id = v_uid;
  if not found then return; end if;

  -- Same rule as proEnded(): a trial or paid plan whose time has run out sees no new leads.
  if v_prof.plan in ('pro', 'business')
     and v_prof.plan_expires_at is not null
     and v_prof.plan_expires_at <= now() then
    return;
  end if;

  select coalesce(s.see_all_niches, false), coalesce(s.see_all_places, false)
    into v_all_niches, v_all_places
    from public.owner_view_switches s where s.user_id = v_uid;
  v_all_niches := coalesce(v_all_niches, false);
  v_all_places := coalesce(v_all_places, false);

  -- Same caps as nicheLimit(): business any, Pro with no end date any, Pro 3, Free 1.
  v_cap := case
    when v_prof.plan = 'business' then 1000
    when v_prof.plan = 'pro' and v_prof.plan_expires_at is null then 1000
    when v_prof.plan = 'pro' then 3
    else 1
  end;

  select array_agg(regexp_replace(lower(x), '[^a-z0-9]', '', 'g'))
    into v_niches from unnest(v_prof.niches[1:v_cap]) x;
  v_niches := coalesce(v_niches, '{}');

  if p_niches is not null then
    select array_agg(regexp_replace(lower(x), '[^a-z0-9]', '', 'g'))
      into v_want from unnest(p_niches) x;
    v_want := coalesce(v_want, '{}');
  end if;

  if v_all_niches then
    v_niches := v_want;            -- null means every niche (owner switch only)
  elsif v_want is not null then
    select coalesce(array_agg(n), '{}') into v_niches
      from unnest(v_niches) n where n = any (v_want);
  end if;

  if v_all_places then
    v_city := p_city;              -- null means every city (owner switch only)
  else
    if p_city is not null
       and p_city is distinct from v_prof.city
       and p_city is distinct from v_prof.business_city then
      return;
    end if;
    v_city := coalesce(p_city, v_prof.city);
  end if;

  return query
  select l.id, l.source, l.source_url, l.post_text, l.poster, l.contact,
         l.niche, l.area, l.budget, l.urgency, l.posted_at, l.score, l.temperature, l.city
    from public.leads l
   where l.intent_status = 'clear'
     and l.posted_at > now() - interval '28 days'
     and (l.temperature in ('hot', 'warm') or (l.temperature = 'cold' and l.score >= 50))
     and (v_city is null or l.city = v_city)
     and (v_niches is null
          or regexp_replace(lower(l.niche), '[^a-z0-9]', '', 'g') = any (v_niches))
   order by l.posted_at desc
   limit least(greatest(coalesce(p_limit, 1000), 1), 1000);
end;
$fn$;

-- The person's own saved leads. Saved leads stay open even after a trial ends (the app says so).
-- Returns the same nesting the Saved page already reads: status, created_at, leads (one object).
create or replace function public.get_my_saved_leads()
returns table (status text, created_at timestamptz, leads jsonb)
language plpgsql
stable
security definer
set search_path = ''
as $fn$
#variable_conflict use_column
declare
  v_uid text := auth.jwt() ->> 'sub';
begin
  if v_uid is null then return; end if;
  return query
  select s.status, s.created_at,
         jsonb_build_object(
           'id', l.id, 'source', l.source, 'source_url', l.source_url,
           'post_text', l.post_text, 'poster', l.poster, 'contact', l.contact,
           'niche', l.niche, 'area', l.area, 'budget', l.budget, 'urgency', l.urgency,
           'posted_at', l.posted_at, 'score', l.score, 'temperature', l.temperature)
    from public.saved_leads s
    join public.leads l on l.id = s.lead_id
   where s.user_id = v_uid
   order by s.created_at desc
   limit 500;
end;
$fn$;

revoke all on function public.get_my_leads(text, text[], int) from public, anon;
revoke all on function public.get_my_saved_leads() from public, anon;
grant execute on function public.get_my_leads(text, text[], int) to authenticated;
grant execute on function public.get_my_saved_leads() to authenticated;
