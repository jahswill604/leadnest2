-- 003: Run on a Supabase BRANCH (or local), after 001 + 002. Everything rolls back.
-- Simulates direct REST access by setting the role and JWT claims.
-- NOT YET RUN: profile triggers (e.g. profiles_check_location) may need valid city values; adjust seeds if one fires.
begin;

insert into public.profiles (user_id, niches, city, plan, plan_expires_at) values
  ('t_free',  '{Real Estate}',        'Port Harcourt', 'free',     null),
  ('t_pro',   '{Real Estate,Cars}',   'Port Harcourt', 'pro',      now() + interval '10 days'),
  ('t_ended', '{Real Estate,Cars}',   'Port Harcourt', 'pro',      now() - interval '1 day'),
  ('t_biz',   '{Real Estate,Cars,Solar}', 'Port Harcourt', 'business', now() + interval '10 days');

insert into public.leads (source, source_url, post_text, contact, niche, city, posted_at, score, temperature, fingerprint, intent_status) values
  ('t','https://t/1','re lead','+234000001','Real Estate','Port Harcourt', now(),80,'hot','t_fp1','clear'),
  ('t','https://t/2','car lead','+234000002','Cars','Port Harcourt', now(),80,'hot','t_fp2','clear'),
  ('t','https://t/3','solar lead','+234000003','Solar','Port Harcourt', now(),80,'hot','t_fp3','clear'),
  ('t','https://t/4','other city','+234000004','Real Estate','Lagos', now(),80,'hot','t_fp4','clear');

create or replace function pg_temp.as_user(uid text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end $$;

do $$
declare n int;
begin
  -- Direct table read must be denied (after 002)
  perform pg_temp.as_user('t_pro');
  begin
    select count(*) into n from public.leads;
    raise exception 'FAIL: direct leads read succeeded';
  exception when insufficient_privilege then null; end;
  reset role;

  -- Free: own single niche only
  perform pg_temp.as_user('t_free');
  select count(*) into n from public.get_my_leads();
  assert n = 1, format('free expected 1, got %s', n);
  select count(*) into n from public.get_my_leads(null, array['Cars']);
  assert n = 0, format('free asking for Cars expected 0, got %s', n);
  reset role;

  -- Ended Pro/trial: nothing
  perform pg_temp.as_user('t_ended');
  select count(*) into n from public.get_my_leads();
  assert n = 0, format('ended expected 0, got %s', n);
  reset role;

  -- Pro: 2 niches; cannot ask for a niche it does not follow; cannot read another city
  perform pg_temp.as_user('t_pro');
  select count(*) into n from public.get_my_leads();
  assert n = 2, format('pro expected 2, got %s', n);
  select count(*) into n from public.get_my_leads(null, array['Solar']);
  assert n = 0, format('pro asking for Solar expected 0, got %s', n);
  select count(*) into n from public.get_my_leads('Lagos');
  assert n = 0, format('pro asking for Lagos expected 0, got %s', n);
  reset role;

  -- Business: 3 niches, never the Lagos lead
  perform pg_temp.as_user('t_biz');
  select count(*) into n from public.get_my_leads();
  assert n = 3, format('business expected 3, got %s', n);
  reset role;

  -- anon is refused
  begin
    set local role anon;
    perform * from public.get_my_leads();
    raise exception 'FAIL: anon could execute get_my_leads';
  exception when insufficient_privilege then null; end;
  reset role;

  raise notice 'ALL LEAD ENTITLEMENT TESTS PASSED';
end $$;

rollback;
