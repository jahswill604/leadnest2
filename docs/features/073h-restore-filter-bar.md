# Feature 073h: Put the Unclear filter bar back (undo auto-apply and narrowing)

Date: 2026-12-13. Follows 073g.

## Why
The owner saw `Filter / 0 of 674 shown` and asked for the filter bar to work as before.

## What changed
- `app/admin/unclear/page.tsx`: the filter bar no longer auto-applies on change (`AutoApply` is not rendered) and the menu numbers count all waiting posts again (`facets`, not `narrowFacets`). Filters apply with the Apply button, as in 073a.
- Kept: hidden bulk actions (073e) and the grouping fixes (Job seeker counts as Job post; X (public post) counts as X; Instagram and TikTok as sources).
- Left in the repo but not used: `app/admin/unclear/filter-auto.tsx` and `narrowFacets` in `unclear-calc.ts`.

## Note
`0 of 674 shown` means some filter was set that no post matches. The Clear link next to Apply resets every filter. The exact filter combination that gave 0 was not captured, so the cause was not confirmed.

## Run and not run
Not built on Vercel and not tested live. No logic test was changed.
