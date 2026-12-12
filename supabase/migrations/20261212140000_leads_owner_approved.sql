-- Feature 050 (applied 2026-12-12): the owner can approve a lead the quality check flagged. Approved leads are never flagged again.
alter table public.leads add column if not exists owner_approved boolean not null default false;
