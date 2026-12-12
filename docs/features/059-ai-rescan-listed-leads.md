# 059 AI rescan of listed leads
Date: 2026-12-12. Commits: `beac4ab` (feature), `88fb48c` (build fix).

What was made: a button on `/admin/unclear`, "Scan listed leads with AI". It checks leads that are already shown to users for three things: clear intent, category fit (does the post belong in the stored niche) and city fit (does it clearly point to a different city). Doubtful ones move to the Unclear list with an `AI:` reason. Each lead is scanned once (`leads.intent_checked_at`). Leads the owner approved (`owner_approved = true`) are never moved.

Files: `lib/engine/ai-review.ts` (Groq, openai/gpt-oss-120b, 8 posts per call), `lib/engine/rescan.ts` (2 calls = 16 posts per step), `app/admin/unclear/scan-actions.ts`, `scan-button.tsx`, `page.tsx`, migration `20261212180000_leads_intent_checked.sql` (column and partial index).

Build fix: the first commit exported `maxDuration` from a `'use server'` file, which Next.js refuses. It now sits in `page.tsx`.

Limits: if Groq leaves a post out of its answer that post stays unchecked and the loop can repeat until Stop is pressed. If the migration is missing the page shows 0 left. Category and city are judged from the post text only. Moved posts are hidden, not deleted.

Owner must do: confirm `GROQ_API_KEY` is in Vercel and the migration is applied, then press the button and review what moved.

Not run: `tsc`, `next build`, a live scan.

Next: 060.
