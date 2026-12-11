-- Owner rule 2026-12-11 (feature 021): quality cold leads (score 50 or more) stay visible until 28 days old.
-- Anything 28 days old or older is deleted every day at 00:05 UTC. Applied to the live database.
alter policy leads_read_fresh on public.leads
  using (
    posted_at > now() - interval '28 days'
    and (temperature in ('hot','warm') or (temperature = 'cold' and score >= 50))
  );

create extension if not exists pg_cron;

select cron.schedule(
  'delete-old-leads',
  '5 0 * * *',
  $$delete from public.leads where posted_at <= now() - interval '28 days'$$
);
