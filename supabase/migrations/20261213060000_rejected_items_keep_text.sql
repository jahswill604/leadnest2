-- Feature 073d: a rejected X post keeps its text (first 1000 characters) and poster, so it can be reviewed or judged again later.
alter table public.rejected_items add column if not exists post_text text, add column if not exists poster text;
comment on column public.rejected_items.post_text is 'Feature 073d: text of a rejected post (first 1000 characters), so it can be reviewed or judged again later.';
