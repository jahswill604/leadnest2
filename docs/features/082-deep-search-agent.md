# 082 Deep search with the Firecrawl agent (test page only)

Commits 764cad3 and 2709b98. Nothing is saved to leads. The main research is unchanged.

- `lib/engine/agent.ts`: strict brief, result schema, start and status calls (POST/GET /v2/agent), `readStatus`, `readItems`, `roundCap`.
- `lib/engine/agent-limits.ts`: 800 credits per round, 1,500 per press, 3 rounds, 50 minimum to start a round.
- `lib/engine/page-read.ts` and `ask-phrase.ts`: helpers shared with Search everywhere.
- `app/admin/test-niches/deep-actions.ts` and `deep.tsx`: start, poll, screen; Deep search box with log and Continue button.
- Each result: skip saved links, skip older than 7 days, same request and city checks as Search everywhere, then the real date is read from the page.
- The screen runs the rounds; it stops when a round finds nothing new, at 3 rounds, at the press cap or at the daily cap.

Status: tests were reported passing by the previous session; not run by the writer of this note. Build and live run not seen.

Risks: a run stopped by its credit cap reports `failed` in Firecrawl's docs, so partial results may be missed (check on first capped run). The button name clashes with the 070b deep web search in `lib/engine/deep-search.ts`.
