-- Feature 057. Applied 2026-12-12. Doubtful posts are hidden from users until the owner lists them.
alter table public.leads add column if not exists intent_status text not null default 'clear' check (intent_status in ('clear','unclear'));
alter table public.leads add column if not exists intent_reason text;
alter policy leads_read_fresh on public.leads using (
  intent_status = 'clear' and posted_at > now() - interval '28 days'
  and (temperature in ('hot','warm') or (temperature = 'cold' and score >= 50))
);
