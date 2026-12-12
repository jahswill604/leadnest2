# 050 Quality check: read, open on X, approve or delete

Date 2026-12-12.

## What was made
- Each lead listed in the Quality check box on `/admin/leads` now has: a tap-to-read full post (`details`, inside the app), an Open on X link, an Approve button, and a Delete button. "Delete all" stays at the bottom.
- Approve sets `leads.owner_approved = true` (new column, migration `20261212140000_leads_owner_approved.sql`, applied). Approved leads stay in the user feed and are never flagged again. Delete uses `removeLeads` (feature 049), so the post is also blocked from coming back.
- Files: `app/admin/quality.ts`, `app/admin/more-actions.ts` (`approveLeadAction`), `app/admin/leads/quality-check.tsx`.

## Checked
Not run: `tsc`, `next build`, live. Vercel builds on push.

## Decisions
- Approve is stored on the lead row, simple and survives the 28 day life of the lead.
- Full post is the stored text; Open on X shows the original.

## Next
Note number 051.
