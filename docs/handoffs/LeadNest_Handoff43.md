# LeadNest Handoff 43 (2026-12-13)

Repo `jahswill604/leadnest2`, branch `main`. Supabase `leadnest` (ref `ppnarptiwftdgkwstklt`). Follows Handoff 42 (feature 073).

## BUILT (all pushed to `main`)
NOT built on Vercel and NOT run live. Only the pure logic test was run: 6 of 6 passed (Node's test runner, on a copy of the files with type stripping).

### 073e Hide bulk actions (commit `e612cea`)
- `app/admin/unclear/bulk-bar.tsx`: new `BulkTools`. Tick boxes, Tick all, Untick all, List ticked, Delete ticked and Delete all N job posts stay hidden until the owner taps Show bulk actions. Hide bulk actions closes them and unticks every box. Per-post List it, Open post and Delete are unchanged.
- `app/admin/unclear/page.tsx` uses `BulkTools`; the per-post tick box has the class `bulk-tick` (hidden by a style tag while closed).

### 073f Filters apply at once, grouping fixes (commit `a60c6d7`)
- Cause of "filters do not filter": the menus only applied after tapping Apply. The filter logic itself matched the stored data.
- `app/admin/unclear/filter-auto.tsx` (new): `AutoApply` submits the filter form when a menu or the contact box changes. Search text still needs Apply or Enter.
- `lib/engine/unclear-calc.ts`: Job seeker, Job or work seeker and AI: Job request count as Job post. X (public post) counts as X. Instagram and TikTok are their own sources.

### 073g Menu counts narrow as you filter
- `lib/engine/unclear-calc.ts`: `narrowFacets`. Each menu counts the posts that pass every other active filter. Options still come from all waiting posts, so the chosen option never disappears.
- `page.tsx` shows the narrowed numbers. The Delete all job posts count is not narrowed.
- Tests added in `unclear-calc.test.ts`. Notes in `docs/features/073e-*.md`, `073f-*.md`, `073g-*.md`. `HANDOFF.md` updated.

## Data seen on 2026-12-13 (Unclear, read only)
673 waiting posts. Sources: Market Square about 526, X about 139, Instagram 8, TikTok 1. Biggest reasons: job post (234), earlier rejected as no clear request (69), no clear sign to buy (51), AI not a purchase (many).

## To check first next time
1. Vercel build of `e612cea`, `a60c6d7` and the 073g commit. If it fails, look at `filter-auto.tsx` (the form id `unclear-filter`) and `BulkTools` in `bulk-bar.tsx` (a `<style>` tag inside a client component).
2. `/admin/unclear` on the iPhone: bulk area hidden at first, Show bulk actions works, the tick boxes are hidden when closed, menus apply at once, numbers narrow.
3. Next Market Square and X rounds in Activity: Unclear rows appear with reasons.

## Open items
1. Rest of the 28 day X check (Firecrawl credits ran out; refresh about 12 hours after 2026-12-13 06:00 UTC): weekly windows 15 Nov to 13 Dec, phrases "looking for", "I need", "where can I".
2. 24 hour rule (`freshness.ts`, feature 048) versus 28 day life: old doubtful posts now go to Unclear. Owner may want a wider window for clear leads.
3. Unclear "AI unsure" group and the job posts: owner to review.
4. HANDOFF.md notes for 068 to 070c still to write.
5. Owner decisions still open: websites credit share (25% or 50%), trial searches filling every slot, category Other, alert channel.

## Rules to keep
One small chunk at a time, push to `main`, note in `docs/features/`, update HANDOFF.md, give the owner a downloadable handoff after every build. Tell the owner what will be built first; after "go", read the repo before building. Never fake a result; say what was not run.
