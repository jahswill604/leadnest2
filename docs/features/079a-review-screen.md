# 079 (part a) Review screen for the new searches

Date 2026-12-13. Owner asked to build everything. Built in the chat through the GitHub connector, on branch `076-window-7days`.

Page `/admin/searches` (nav item "New searches"), files `app/admin/searches/page.tsx` and `actions.ts`.
- Switch Manual/Automatic: `engine_control.new_searches_auto`. Manual: the daily 5 wait as `proposed`. Automatic: they go to `trial`; switching to Automatic also approves the waiting ones.
- Proposed list: Approve (to `trial`), Reject (to `blacklisted`, reason "Rejected in review", kept), Approve all.
- Blacklisted list: phrase, place, platforms searched of 5, runs, leads, date, reason; Unblacklist (back to `trial`, counters reset). Shows the newest 100.
- Every action calls `requireAdmin()` and logs an owner event. Nothing is deleted.

Not checked: not type checked, not tested, not run live. Not built: the all-platform run and the automatic blacklist after a run (077, 078).
