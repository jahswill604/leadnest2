# 088. Two fixes after the first live search (2026-12-14)

Live log + database showed: a press searched only 2 of 8 phrases ("step time is up"), the same 2 every press ("who knows" and "abeg who fit" at 3 tries each, the other six at 1 try, "abeg who fit" retired with 0 leads), then the engine rested 4 hours because the other phrases had been used within 3 hours. Groq never wrote anything.

- Fix 1 (my bug in 087): the 3 hour wait between Groq top-ups was counted from the newest `generated_at` of ALL phrases, so the 8 starting phrases (saved at the first run) blocked Groq for 3 hours. `lastGroqAt` in `catchall-gen-calc.ts` now counts only rows with `origin = 'groq'`. `catchall-topup.ts` reads `origin` for this.
- Fix 2: `dueOpeners` in `catchall-run.ts` returned the chosen phrases in database order (`all.filter(...)`), which threw away the ranking from `nextOpeners` / `oldestOpeners`. A step only has time for about 2 searches, so the order decides which run. `keepOrder` (in `catchall-gen-calc.ts`) now keeps best first: winners by latest find, then the least recently searched.
- Tests: 215 pass (2 new: `lastGroqAt`, `keepOrder`). `tsc --noEmit` only the old `business.test.ts` error. NOT run: Vercel build, a live Groq call, a live search.
- Not changed, seen in the log: of 30 results for "who knows", 27 were noise (Google redirect links, TikTok topic pages, news and company pages). `who knows` is still a winner by seed even with 0 leads found.
