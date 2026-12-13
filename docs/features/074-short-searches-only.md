# 074 Only short searches

Owner decision (2026-12-13): delete long searches for good, do not park them.

- Rule: ask phrase of at most 4 words, not ending in a, an, the, reliable, good or trusted.
- Deleted about 173,000 queries on all platforms; about 32,000 remain, including all 18 X and 3 Instagram winners.
- Trigger `block_long_query` skips long queries on insert (tested with one).
- `phraseToQueries` and the Groq prompt follow the same rule.
- Migrations `20261213080544` and `20261213083119`, both applied.

Not run: project tests, and no research round after the change.
