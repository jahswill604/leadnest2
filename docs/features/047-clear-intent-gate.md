# 047 Clear-intent gate and quality check
Date 2026-12-12

What was made: a rule that keeps only real requests. Owner reported saved X posts that were not leads: a movie wish, a car-hire commentary, a business reply, a holiday opinion, a cake advert, a jacket-in-a-picture question.

Files: `lib/engine/intent.ts` (`judgeIntent`), `intent.test.ts` (13 tests, the owner's 7 bad posts plus 6 good requests), `social.ts` (X parser now calls the gate after the old checks), `app/admin/quality.ts`, `leads/quality-check.tsx`, `more-actions.ts` (`removeLowIntentAction`), `leads/page.tsx` (quality box, count of category Other).

Rules, in order (plain code, no AI, rule 21): over 100 words; two or more joined excerpts; seller voice (order, price, WhatsApp, we can supply); general comment; reply or advice; hypothetical or opinion; points at a picture; asks for a film or song; meme; and finally the post must contain a first-person ask (I need, looking for, anyone who sells, where can I buy, please recommend, how much is). A rejected post is logged in `rejected_items` with the reason.

What the owner sees: /admin/leads shows a Quality check box listing stored social leads that fail, with the reason, and a button to remove them. Market Square leads are never judged or removed by it.

Decisions: a lead is a person who wants to buy, hire, rent or find; sellers advertising are rejected. Rules are strict on purpose; a few real long requests will be lost.

Checked: `tsc` clean, 55 tests pass. NOT run live. The 35 versus 41 gap is not proven: the app feed shows only a user's chosen categories and rows allowed by the 28-day rule, while /admin counts every row. /admin/leads now shows how many are in category Other.
Owner must do: open /admin/leads, read the Quality check list, tap Remove.
Next: tune the rules on real rejected posts; consider the same gate for Market Square if bad ones appear.
