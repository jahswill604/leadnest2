-- Feature 075: replace the app's self-call (Vercel answered it with 508) by a Supabase minute timer.
-- Every minute `engine_tick` asks the engine route for ONE step, but only while a research is open, the engine is
-- not paused and no step holds the lease. The trigger secret and the site address are read from Supabase Vault
-- (names: engine_trigger_secret, engine_url). Nothing secret is stored in this file.
create extension if not exists pg_net;

create or replace function public.engine_tick() returns text
language plpgsql
security definer
set search_path = public, vault, net
as $$
declare
  c record;
  v_secret text;
  v_url text;
begin
  select research_active, paused, research_lease_until into c from public.engine_control where id = 1;
  if not found or c.research_active is not true or c.paused is true then
    return 'idle';
  end if;
  if c.research_lease_until is not null and c.research_lease_until > now() then
    return 'step running';
  end if;
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'engine_trigger_secret';
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'engine_url';
  if v_secret is null or v_url is null then
    return 'secrets missing';
  end if;
  perform net.http_get(
    url := rtrim(v_url, '/') || '/api/engine/run?chain=1',
    headers := jsonb_build_object('Authorization', 'Bearer ' || v_secret),
    timeout_milliseconds := 10000
  );
  return 'called';
end;
$$;

revoke all on function public.engine_tick() from public, anon, authenticated;

select cron.schedule('engine-tick', '* * * * *', $cron$select public.engine_tick()$cron$);
-- pg_cron keeps one log row per run; keep two days only.
select cron.schedule('engine-tick-cleanup', '17 3 * * *', $cron$delete from cron.job_run_details where end_time < now() - interval '2 days'$cron$);
