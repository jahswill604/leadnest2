-- Feature 085b: the minute timer also runs while Automatic is ON (before: only while a research was open),
-- so the web search keeps stepping on its own. Same function as 20261213104052, one changed condition. APPLIED to the live database.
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
  select research_active, auto_mode, paused, research_lease_until into c from public.engine_control where id = 1;
  if not found or c.paused is true or (c.research_active is not true and c.auto_mode is not true) then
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
