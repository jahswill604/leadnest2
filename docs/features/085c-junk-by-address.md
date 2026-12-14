# 085c. Junk by address (2026-12-14)

- `isJunkAddress` (`lib/engine/catchall-calc.ts`): true only for a topic/hashtag page (TikTok discover/tag/search, Instagram explore/tags/popular, `/hashtag/`, `/search?`) or a Google `/goto` redirect whose real address is hidden. It never reads the text. Reels and real posts are not touched.
- The web search now treats those addresses as noise: they go to `rejected_items` and never reach the Unclear list.
- Unclear page, "Show bulk actions": "Move N junk posts to rejected" (asks first, shows the count and 4 examples). Nothing is deleted for good: the rows are first kept in `engine_kv` key `junk_undo` (max 500), then copied to `rejected_items` and removed from `leads`. "Undo" puts them back and removes them from rejected.
- Undo note: the database trigger `leads_skip_duplicate` may skip a restored post if a near copy was saved meanwhile.
- Tests: 203 pass. Not tested live: the Move and Undo buttons (press Move, then Undo, on the phone).
