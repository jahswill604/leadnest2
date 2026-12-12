alter table public.leads add column if not exists intent_checked_at timestamptz;
create index if not exists leads_intent_unchecked_idx on public.leads (posted_at desc) where intent_status = 'clear' and intent_checked_at is null;
