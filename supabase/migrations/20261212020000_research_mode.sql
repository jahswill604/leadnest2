-- Feature 036: Manual or Automatic research. Manual is the default.
alter table public.engine_control
  add column if not exists auto_mode boolean not null default false,
  add column if not exists research_active boolean not null default false,
  add column if not exists research_started_at timestamptz,
  add column if not exists research_finished_at timestamptz,
  add column if not exists research_steps int not null default 0,
  add column if not exists research_credits int not null default 0,
  add column if not exists research_note text;
