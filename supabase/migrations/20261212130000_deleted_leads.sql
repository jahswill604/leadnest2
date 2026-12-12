-- Feature 049: owner-deleted leads stay deleted (applied to project ppnarptiwftdgkwstklt on 2026-12-12).
-- The engine can read the same post again, but the database refuses to store a lead whose source_url is on this list.
-- Separate from rejected_items on purpose: the Advanced reset clears rejected_items, never this table.
create table if not exists public.deleted_leads (
  source_url text primary key,
  reason text not null default 'owner deleted',
  post_text text,
  deleted_at timestamptz not null default now()
);
alter table public.deleted_leads enable row level security; -- no policies: service role only

create or replace function public.skip_deleted_lead()
returns trigger
language plpgsql
set search_path to 'public'
as $$
begin
  if exists (select 1 from public.deleted_leads d where d.source_url = new.source_url) then
    return null;
  end if;
  return new;
end $$;

drop trigger if exists leads_skip_deleted on public.leads;
create trigger leads_skip_deleted before insert on public.leads
  for each row execute function public.skip_deleted_lead();
