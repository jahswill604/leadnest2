-- 001: ADDITIVE. Safe to run before any app change. Does not alter existing access.
-- Assumptions to confirm (marked ASSUME): paid = plan in (pro,business) and not expired;
-- free/expired accounts see only their first niche and never see contact/source_url.

create index if not exists leads_city_posted_idx on public.leads (city, posted_at desc);
create index if not exists leads_niche_posted_idx on public.leads (niche, posted_at desc);

create or replace function public.get_my_leads(
  p_niche text default null,
  p_limit int default 50,
  p_before_posted timestamptz default null,
  p_before_id uuid default null
)
returns table (
  id uuid, source text, source_url text, post_text text, poster text,
  contact text, niche text, area text, city text, budget text, urgency text,
  posted_at timestamptz, score int, temperature text, can_contact boolean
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
  v_paid boolean;
  v_niches text[];
  v_all_niches boolean := false;
  v_all_places boolean := false;
  v_limit int := least(greatest(coalesce(p_limit, 50), 1), 100);
  v_days int;
begin
  if v_uid is null then return; end if;

  select * into v_prof from public.profiles pr where pr.user_id = v_uid;
  if not found then return; end if;

  v_paid := v_prof.plan in ('pro', 'business')
            and (v_prof.plan_expires_at is null or v_prof.plan_expires_at > now());

  -- ASSUME: unpaid/expired/trial-ended accounts follow 1 niche (matches profiles_enforce_plan).
  v_niches := case when v_paid then v_prof.niches
                   else v_prof.niches[1:1] end;

  select coalesce(s.see_all_niches, false), coalesce(s.see_all_places, false)
    into v_all_niches, v_all_places
    from public.owner_view_switches s where s.user_id = v_uid;
  v_all_niches := coalesce(v_all_niches, false);
  v_all_places := coalesce(v_all_places, false);

  v_days := least(greatest(coalesce(v_prof.window_days, 28), 1), 28);

  return query
  select l.id, l.source,
         case when v_paid then l.source_url end,
         l.post_text, l.poster,
         case when v_paid then l.contact end,
         l.niche, l.area, l.city, l.budget, l.urgency,
         l.posted_at, l.score, l.temperature, v_paid
    from public.leads l
   where l.intent_status = 'clear'
     and l.posted_at > now() - make_interval(days => v_days)
     and (l.temperature in ('hot', 'warm') or (l.temperature = 'cold' and l.score >= 50))
     and (v_all_niches or l.niche = any (v_niches))
     and (p_niche is null or l.niche = p_niche)
     and (v_all_places or l.city = v_prof.city)
     and not exists (select 1 from public.hidden_leads h
                      where h.user_id = v_uid and h.lead_id = l.id)
     and (p_before_posted is null
          or (l.posted_at, l.id) < (p_before_posted, coalesce(p_before_id, 'ffffffff-ffff-ffff-ffff-ffffffffffff'::uuid)))
   order by l.posted_at desc, l.id desc
   limit v_limit;
end;
$fn$;

create or replace function public.get_my_saved_leads()
returns table (
  saved_id uuid, status text, note text, saved_at timestamptz,
  lead_id uuid, source text, source_url text, post_text text, poster text,
  contact text, niche text, area text, city text, budget text, urgency text,
  posted_at timestamptz, score int, temperature text, can_contact boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $fn$
#variable_conflict use_column
declare
  v_uid text := auth.jwt() ->> 'sub';
  v_paid boolean;
begin
  if v_uid is null then return; end if;
  select (pr.plan in ('pro','business') and (pr.plan_expires_at is null or pr.plan_expires_at > now()))
    into v_paid from public.profiles pr where pr.user_id = v_uid;
  if not found then return; end if;

  return query
  select s.id, s.status, s.note, s.created_at,
         l.id, l.source,
         case when v_paid then l.source_url end,
         l.post_text, l.poster,
         case when v_paid then l.contact end,
         l.niche, l.area, l.city, l.budget, l.urgency,
         l.posted_at, l.score, l.temperature, v_paid
    from public.saved_leads s
    join public.leads l on l.id = s.lead_id
   where s.user_id = v_uid
   order by s.created_at desc
   limit 500;
end;
$fn$;

revoke all on function public.get_my_leads(text, int, timestamptz, uuid) from public, anon;
revoke all on function public.get_my_saved_leads() from public, anon;
grant execute on function public.get_my_leads(text, int, timestamptz, uuid) to authenticated;
grant execute on function public.get_my_saved_leads() to authenticated;
