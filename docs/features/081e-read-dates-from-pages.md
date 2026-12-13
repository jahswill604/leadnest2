# 081e: read real dates from pages (test page only)

**What:** on `/admin/test-niches` "Search everywhere", a result with no date is opened (1 credit) and its real date is read, so the 7-day rule can be applied to it.

**How the date is found (in this order):**
1. The post's own date (X) or the date inside the TikTok or Instagram link.
2. The page details (published time and similar keys), in `lib/engine/page-date.ts`.
3. The first 2,500 characters of the page text: "3 days ago", "yesterday", "Dec 9, 2026", "8 December 2026", "2026-12-07".
A date in the future or before 2015 is ignored. A page that gives no date stays "date unknown".

**Changes:**
- New `lib/engine/page-date.ts` (pure code) and `page-date.test.ts` (6 tests).
- `everywhere-actions.ts`: up to 8 pages opened per source (was 4); the whole page is read, not only the main part; each row says where its date came from (post date, link date, page date); the summary line says how many pages were opened and how many dates were found.
- `everywhere.tsx`: the help line mentions the credit cost.

**Not changed:** the main research and its 24 hour rule; nothing is saved from this page.

**Limits:** Facebook, Instagram and TikTok pages may hide the date from a page open. Those stay "date unknown". Each opened page costs 1 credit, so one "Search everywhere" can cost up to about 56 more credits than 081d.

**Checked:** the 6 date tests pass (run alone with Node). The full test suite, the type check and the Vercel build were not run by me; live search not tried.
