create or replace function public.skip_duplicate_lead() returns trigger language plpgsql set search_path = public as $$
declare t text := regexp_replace(lower(coalesce(new.post_text,'')), '[^a-z0-9]+', '', 'g');
begin
  if length(t) >= 20 and exists (
    select 1 from public.leads l
    where l.source_url <> new.source_url
      and regexp_replace(lower(coalesce(l.post_text,'')), '[^a-z0-9]+', '', 'g') = t
      and (l.contact = new.contact or length(t) >= 60)
  ) then
    return null;
  end if;
  return new;
end $$;
drop trigger if exists leads_skip_duplicate on public.leads;
create trigger leads_skip_duplicate before insert on public.leads for each row execute function public.skip_duplicate_lead();
