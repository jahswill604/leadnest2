# 082h. The daily budget no longer cuts an agent round short

Owner's runs stopped at "Per-request credit limit reached (189 credits)" and then "(46 credits)". Cause: `startDeepAction` and `startAllNichesAction` took the smallest of the round cap, the press cap and `creditsLeft('social')` (the app's daily budget left), and sent that as Firecrawl's `maxCredits`. As the day's budget ran down, each round got a smaller cap.

- `deep-actions.ts`: the daily budget is no longer part of the cap. Credits used are still counted with `recordCredits`, so the daily meter stays true.
- `agent-limits.ts`: `ALL_CAP` 400 to 800 (same as `ROUND_CAP`). `PRESS_CAP` stays 1,500 and `ALL_ROUNDS` 3.
- Still in force: the per-round cap (800) and the per-press cap (1,500). Raise them in `agent-limits.ts` for more. The main research's own daily cap is unchanged.
- NOT run by the author: tests, type check, Vercel build, live run. Real spend per press can now reach 1,500 credits on Firecrawl whatever the app's daily budget says.
