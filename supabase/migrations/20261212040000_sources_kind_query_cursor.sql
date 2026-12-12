-- Feature 031/032 write sources rows of kind 'query' and 'cursor'; the first check only allowed 'social' and 'website'.
alter table public.sources drop constraint if exists sources_kind_check;
alter table public.sources add constraint sources_kind_check check (kind = any (array['social','website','query','cursor']));
