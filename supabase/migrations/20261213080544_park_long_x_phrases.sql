-- Feature 074, first step (was applied to the database but never committed). Replaced by 20261213083119.
create or replace function public.is_long_x_query(u text) returns boolean language sql immutable set search_path = '' as $$
  select coalesce(
    array_length(regexp_split_to_array(btrim(substring(u from '^x:query:"([^"]+)" "[^"]+"$')), '\s+'), 1) > 4
    or btrim(substring(u from '^x:query:"([^"]+)" "[^"]+"$')) ~* '(^|\s)(a|an|the|reliable)$', false)
$$;

create or replace function public.park_long_x_query() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.platform = 'x' and new.kind = 'query' and public.is_long_x_query(new.url) then
    new.status := 'legacy';
  end if;
  return new;
end $$;

drop trigger if exists park_long_x_query on public.sources;
create trigger park_long_x_query before insert on public.sources for each row execute function public.park_long_x_query();

update public.sources set status = 'legacy'
where platform = 'x' and kind = 'query' and status = 'trial' and public.is_long_x_query(url);
