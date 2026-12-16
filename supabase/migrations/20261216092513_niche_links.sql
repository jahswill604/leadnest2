-- Chunk A. The pages a niche found are kept here, so a retry after "Groq is busy" does not search again.
-- Already applied to Supabase project ppnarptiwftdgkwstklt (version 20261216092513). Safe to apply twice.
alter table public.job_run_niches add column if not exists links jsonb;
