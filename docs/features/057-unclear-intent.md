# 057 Unclear intent list
Date: 2026-12-12

What was made: `/admin/unclear` page. Posts that are not clearly buying, hiring or renting are hidden from users until the owner taps List it. Delete blocks them for good.

Files: `lib/engine/business.ts` (+ test), `ai-intent.ts`, `check-intent.ts`, `social-run.ts`, `runner.ts`, `app/admin/unclear/*`, `admin-nav.tsx`, migration `20261212170000_leads_unclear_intent.sql` (applied).

Stored posts: the AI assistant reviewed them on 2026-12-12 and moved 29 to unclear (including the asuk_gift post).

Decisions: the AI check (Vercel AI Gateway, claude-haiku-4.5) runs only on posts the rules pass. It is OFF until a card is added in the Vercel AI Gateway page (test call returned 403); until then the rules decide alone. Obvious adverts and memes rejected by the older gate are still rejected, not listed.

Owner must do: open `/admin/unclear` and review. Optional: add the card to turn on the AI.

Not done: `/admin/leads` counts still include unclear posts. Not run: `tsc`, `next build`, live research.

Next: 058.
