# Feature 073f: Unclear filters apply at once, grouping fixes

Date: 2026-12-13. Follows 073a and 073e.

## Why
The owner said the Unclear filters did not seem to filter. The filter logic matched the stored data, but the menus only applied after tapping Apply, which is easy to miss on a phone. A few posts were also put in the wrong group.

## What changed
- `app/admin/unclear/filter-auto.tsx` (new): `AutoApply` submits the filter form when a menu or the contact box changes. Search text still needs Apply or Enter. Changing a filter goes back to page 1.
- `app/admin/unclear/page.tsx`: the filter form has the id `unclear-filter` and renders `AutoApply`.
- `lib/engine/unclear-calc.ts`:
  - Reasons "Job seeker", "Job or work seeker" and "AI: Job request..." now count as Job post (7 posts that were in Other or AI unsure only).
  - Source "X (public post)" counts as X. Instagram and TikTok are their own sources.
- `lib/engine/unclear-calc.test.ts`: new cases for both fixes.

## Not changed
The numbers in each menu still count all waiting posts, not only the filtered ones.

## Run and not run
Run: the pure logic test with Node's test runner (5 of 5 passed, run on a copy of the files with type stripping).
Not run: the Vercel build and the live page. The auto-apply behaviour on the iPhone is not tested.
