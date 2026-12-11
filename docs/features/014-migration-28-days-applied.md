# 014 Database migration for 28 days applied
2026-12-11

What was made: the AI applied `supabase/migrations/20261211000000_window_28_days.sql` directly to the Supabase project `leadnest` (ref `ppnarptiwftdgkwstklt`) with the Supabase tool, as migration `window_28_days`. The owner no longer has to run it.

Verified in the live database: `profiles_window_days_check` is `window_days` 1 to 28; the `window_days` default is 28; the `leads_read_fresh` policy is `posted_at` in the last 28 days AND `temperature` in hot or warm.

Note: the Supabase connector lists many projects on the owner's account. Only `leadnest` (ref `ppnarptiwftdgkwstklt`) belongs to LeadNest. Never touch the others.

Chunk 14b is now fully DONE.

Owner must do: nothing for this. Still open for chunk 15: connect Clerk to Supabase (Third-Party Auth) if not done yet.

Next: chunk 15, save onboarding to Supabase and add the Finish button.
