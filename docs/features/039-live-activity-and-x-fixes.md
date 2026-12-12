# 039 Live activity log and X fixes
2026-12-12, commit `1a30424` and the migrations `20261212040000` and `20261212050000`.

Found by the owner: pressing Run research showed no progress. Real causes:
1. `sources` only allowed kinds social and website; X wrote query and cursor (fixed by migration 040000).
2. `findPosts` could not read the real X answer `{data:{alexandria:[{data:{data:[posts]}}]}}`, so every search found 0 posts. Now it walks the whole response (`firecrawl.ts`, test `firecrawl.shape.test.ts` uses the real shape).
3. X cost fell back to 30 credits per search when no cost was found, so 4 searches used the whole X share (120 of 178). A real call on 2026-12-12 reported `creditsCost: 0` (free credits). The fallback is now 5 (billing page) and the cost is read from the top of the response or under `data`. Today's X count was corrected from 120 to 20 by hand.

New: table `engine_log` (trimmed after 2 days), `lib/engine/activity.ts` (`logActivity`, `recentActivity`, `progress`), `app/admin/live-log.tsx` (refreshes every 4 seconds, warns after 3 quiet minutes). Market Square, X and the queue write plain-words lines (page read, saved, rejected with reason, X query with posts found and credits, budget stops).

Owner skill (`generate-leads`) used as context only: short queries (3 to 8 words), X dates verify cleanly, Facebook excerpts need profile link, websites need a direct contact, source ledger with sites searched versus sites that gave leads. Owner rules win: 10,000+ queries and 50,000+ websites, not 10 to 30.

Not done yet: website discovery (the `web` query plan has no handler), so only Market Square is searched as a website. Not run through `tsc` or `next build`.

Owner must do: wait for the Vercel build, Run research now, watch Live activity.
Next: website discovery batch using `plan('web')`, then Facebook excerpt parser.
