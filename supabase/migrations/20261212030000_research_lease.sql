-- Feature 037: one research step at a time (lease). Service role only; engine_control already has RLS on and no policies.
alter table public.engine_control add column if not exists research_lease_until timestamptz;
