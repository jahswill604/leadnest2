# LeadNest Handoff 44 (2026-12-13)

Repo `jahswill604/leadnest2`, branch `main`. Supabase `leadnest` (ref `ppnarptiwftdgkwstklt`). Follows Handoff 43 (features 073e to 073g).

## BUILT (all pushed to `main`)
NOT built on Vercel and NOT run live. The only test run was the pure logic test (6 of 6 passed) before 073h. 073h changes no logic.

### 073h Put the Unclear filter bar back (commit `9cf510d`)
- Why: the owner saw `Filter / 0 of 674 shown` and asked for the filter bar to work as before.
- `app/admin/unclear/page.tsx`: the filters apply with the Apply button again (no auto-apply), and the menu numbers count all waiting posts again.
- `0 of 674 shown` means some filter was set that no post matches. The Clear link next to Apply resets all filters. The exact filter combination that gave 0 was not captured, so the cause is NOT confirmed. It may have been the auto-apply from 073f setting a filter without the owner noticing.
- Note in `docs/features/073h-restore-filter-bar.md`.

### State of the Unclear page after 073h
- Kept: hidden bulk actions with Show bulk actions (073e, commit `e612cea`); grouping fixes in `unclear-calc.ts` (Job seeker, Job or work seeker and AI: Job request count as Job post; X (public post) counts as X; Instagram and TikTok are their own sources) (073f, commit `a60c6d7`).
- Written but NOT used: `app/admin/unclear/filter-auto.tsx` (auto-apply on change) and `narrowFacets` in `lib/engine/unclear-calc.ts` (menu numbers that narrow) (073f and 073g, commit `5f2cdb9`). They can be wired in again once the cause of the 0 result is known, or deleted.
- Not done: `HANDOFF.md` index for 068 to 070c.

## Not code: lead search with the owner's skill (generate-leads)
- The owner uploaded the skill `Master_lead_improved (generate-leads)`. It was followed for Port Harcourt, all four niches, buyers and renters, a 7 day window (6 to 13 Dec 2026), X, TikTok, other social pages and open websites.
- Result: 2 HOT leads (both X, dates reported by the Firecrawl research job, not confirmed by a page scrape). Lead details are in the chat only, not in this public repo.
- Not met: the skill asks for 10 to 30 websites; only 8 were searched because site discovery was not run first. Facebook pages cannot be scraped. TikTok and Instagram gave no qualifying lead. The owner's 10,000 target was not reachable.
- The page scrape of an X post needed the owner's approval and timed out, so the two dates were not confirmed by a scrape.
- Firecrawl is working again (the credits had run out earlier). About 8 credits went on the first search round; the research job's credits were not reported.

## To check first next time
1. Vercel build of `9cf510d` (and `e612cea`, `a60c6d7`, `5f2cdb9` before it). If it fails, look at `BulkTools` in `bulk-bar.tsx` (a `<style>` tag inside a client component).
2. `/admin/unclear` on the iPhone: all 674 show with no filter set; Apply works; Clear resets; Show bulk actions works.
3. If `0 shown` appears again, ask the owner which filters were picked.
4. Next Market Square and X rounds in Activity: Unclear rows appear with reasons.

## Open items
1. Decide: bring back auto-apply and narrowing numbers (after the 0 result is explained), or delete `filter-auto.tsx` and `narrowFacets`.
2. Lead search: run site discovery to reach 10 to 30 websites; run more rounds on request ("continue"); warm leads were not shown.
3. Rest of the 28 day X check: weekly windows 15 Nov to 13 Dec, phrases "looking for", "I need", "where can I".
4. 24 hour rule (`freshness.ts`, feature 048) versus 28 day life: old doubtful posts now go to Unclear. Owner may want a wider window for clear leads.
5. Unclear "AI unsure" group and the job posts: owner to review.
6. HANDOFF.md notes for 068 to 070c still to write.
7. Owner decisions still open: websites credit share (25% or 50%), trial searches filling every slot, category Other, alert channel.

## Rules to keep
One small chunk at a time, push to `main`, note in `docs/features/`, update HANDOFF.md, give the owner a downloadable handoff after every build. Tell the owner what will be built first; after "go", read the repo before building. Never fake a result; say what was not run. The repo is public: no lead names, handles or phone numbers in it.
