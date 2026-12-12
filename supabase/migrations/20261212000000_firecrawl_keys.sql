-- Feature 033: Firecrawl key pool state. fp = first 10 hex of sha256(key), never the key itself.
create table if not exists public.firecrawl_keys (
  fp text primary key,
  slot int not null,
  exhausted_at timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.firecrawl_keys enable row level security; -- no policies: service role only
