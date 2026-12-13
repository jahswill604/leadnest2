# 073 Unclear page filters, bulk actions, rejected text (2026-12-13)

Owner approved: make the Unclear list easy to go through (filters, states, ranking), act on many at once, and stop losing the text of rejected X posts.

## Built
- 073a: `lib/engine/unclear-calc.ts` (+ test, 4 of 4 passed locally) and `app/admin/unclear/page.tsx`. Filters: source, reason, city, category, age, has contact, text search. Best-first ranking or newest first. 50 per page. Counts shown in each menu.
- 073b: `app/admin/unclear/bulk-actions.ts` and `bulk-bar.tsx`. Tick boxes, List ticked, Delete ticked, Delete all job posts. Deletes use `removeLeads`, so links cannot come back.
- 073d: migration `20261213060000_rejected_items_keep_text.sql` (applied). `social-run.ts` stores `post_text` and `poster` on every rejected X post.

## Not run
No Vercel build and no live check yet. Only the pure logic test ran.
