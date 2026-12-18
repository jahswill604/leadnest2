-- 003: Run on a Supabase BRANCH (or local), after 001 + 002. Everything rolls back.
-- Simulates direct REST access by setting the role and JWT claims.
begin;

insert into public.profiles (user_id, niches, city, plan, plan_expires_at) values
  ('t_free',    '{Real Estate,Cars}', 'Port Harcourt', 'free',     null),
  ('t_pro',     '{Real Estate,Cars}', 'Port Harcourt', 'pro',      now() + interval '10 days'),
  ('t_expired', '{Real Estate,Cars}', 'Port Harcourt', 'pro',      now() - interval '1 day'),
  ('t_biz',     '{Real Estate,Cars,Solar}', 'Port Harcourt', 'business', now() + interval '10 days');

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
declare n int; c int;
begin
  -- Direct table read must be denied for every user
  perform pg_temp.as_user('t_pro');
  begin
    select count(*) into n from public.leads;
    raise exception 'FAIL: direct leads read succeeded';
  exception when insufficient_privilege then null; end;
  reset role;

  -- free: 1 niche, no contact
  perform pg_temp.as_user('t_free');
  select count(*), count(contact) into n, c from public.get_my_leads();
  assert n = 1 and c = 0, format('free expected 1 lead, 0 contacts; got %s/%s', n, c);
  reset role;

  -- expired pro behaves like free
  perform pg_temp.as_user('t_expired');
  select count(*), count(contact) into n, c from public.get_my_leads();
  assert n = 1 and c = 0, format('expired expected 1/0; got %s/%s', n, c);
  reset role;

  -- pro: 2 niches, contact visible
  perform pg_temp.as_user('t_pro');
  select count(*), count(contact) into n, c from public.get_my_leads();
  assert n = 2 and c = 2, format('pro expected 2/2; got %s/%s', n, c);
  reset role;

  -- business: 3 niches, never the Lagos lead
  perform pg_temp.as_user('t_biz');
  select count(*), count(contact) into n, c from public.get_my_leads();
  assert n = 3 and c = 3, format('business expected 3/3; got %s/%s', n, c);
  reset role;

  -- anon / no JWT gets nothing
  begin
    set local role anon;
    perform * from public.get_my_leads();
    raise exception 'FAIL: anon could execute get_my_leads';
  exception when insufficient_privilege then null; end;
  reset role;

  raise notice 'ALL LEAD ENTITLEMENT TESTS PASSED';
end $$;

rollback;
