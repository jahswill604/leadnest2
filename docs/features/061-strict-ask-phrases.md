# 061 Strict ask phrases
2026-12-12, commits 71b54f1, 436fefa, cfa6f7a

What was made: X queries now keep the format that found real leads. The AI (Groq, `ai-queries.ts`) writes ONLY short ask phrases (1 to 5 words, no place, no item). `phraseToQueries` in `x-cycle-calc.ts` builds every query as `"phrase" "Port Harcourt"` and `"phrase" "Portharcourt"`, so the AI cannot change the format. The cycle (`x-cycle.ts`) is one generation per cycle under niche `Ask phrases`: weekly about 40 queries, start-up about 60.

Why: 18 winners all had exactly two quoted parts (ask phrase + city). Neighbourhood queries such as `"please recommend" "Choba"` found nothing.

Data fix (Supabase, done by hand): every trial not matching `^"phrase" "(Port Harcourt|Portharcourt|Rivers State)"$` was set to `legacy`. Nothing deleted. X queries: 18 winner, 148 trial, 7,684 legacy. `x_cycle.last_run_at` set to null so the next heartbeat starts a fresh cycle.

Automatic or manual: automatic is the default (`x_cycle.enabled` = true, weekly). For manual, switch it off in `/admin/settings` > X queries and use the Create batch button.

Not checked: `tsc`, `npm test`, `next build`, the Vercel build, a live Groq call. Not built: typing your own queries by hand.
Next: watch the first new cycle's notes, then the trial and winner counts after a few days.
