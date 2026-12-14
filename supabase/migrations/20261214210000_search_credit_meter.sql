-- Feature 084c: the search engine counts its credits on its own meter, so it never eats X's daily allowance.
alter table public.credit_days drop constraint if exists credit_days_source_check;
alter table public.credit_days add constraint credit_days_source_check check (source in ('websites', 'social', 'search'));
