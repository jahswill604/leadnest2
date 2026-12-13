# Feature 073e: Hide bulk actions on Unclear

Date: 2026-12-13. Follows 073b.

## Why
The owner was afraid of tapping a bulk button by mistake (List ticked, Delete ticked, Delete all job posts).

## What changed
- `app/admin/unclear/bulk-bar.tsx`: new `BulkTools` wrapper. Hidden by default. One small button, Show bulk actions, reveals the bulk bar (tick all, untick all, List ticked, Delete ticked) and Delete all N job posts. Hide bulk actions closes them again and unticks every box.
- The per-post tick boxes are hidden with the class `bulk-tick` until bulk actions are shown.
- `app/admin/unclear/page.tsx`: uses `BulkTools` in place of `BulkBar` and `DeleteJobPosts`; checkbox has the `bulk-tick` class.

## Not changed
- The per-post List it, Open post and Delete buttons.
- The server actions and their confirmation questions.
- No database change.

## Not run
Not built on Vercel and not tested live. No automated test covers this change.
