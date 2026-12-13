-- Feature 074 (owner decision): only short searches. Long or unfinished ones are deleted for good and can never be inserted again.
-- Short = the quoted ask phrase has at most 4 words and does not end in a, an, the, reliable, good or trusted.
create or replace function public.is_long_query(platform text, u text) returns boolean language sql immutable set search_path = '' as $$
  select case
    when platform = 'x' and u !~ '^x:query:"[^"]+" "[^"]+"$' then true
    else coalesce(
      array_length(regexp_split_to_array(btrim(substring(u from '"([^"]+)"')), '\s+'), 1) > 4
      or btrim(substring(u from '"([^"]+)"')) ~* '(^|\s)(a|an|the|reliable|good|trusted)$', false)
  end
$$;

drop trigger if exists park_long_x_query on public.sources;
drop function if exists public.park_long_x_query();
drop function if exists public.is_long_x_query(text);

delete from public.sources
where kind = 'query' and ((platform = 'x' and status = 'legacy') or public.is_long_query(platform, url));

create or replace function public.block_long_query() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.kind = 'query' and public.is_long_query(new.platform, new.url) then
    return null;
  end if;
  return new;
end $$;

create trigger block_long_query before insert on public.sources for each row execute function public.block_long_query();
