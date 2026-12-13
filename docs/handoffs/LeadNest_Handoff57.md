# LeadNest Handoff 57 (13 December 2026, 081e read dates from pages)

This replaces Handoff 56. Read "For the next AI agent" at the bottom first.

## What is next and what has been done

**Next:**
1. **Owner:** wait for the Vercel build of 081e, refresh "Test niches", search `need a plumber` in "Search everywhere", send the results (check the line "Opened N pages, found a date on M").
2. Add working sources to the main research only when the owner says so (the 7-day rule and the date reading are still test page only).
3. Instagram rejected-text and price-question changes: still not built.
4. Owner decision still open: should the main research also move from 24 hours to 7 days? Not changed yet.

**Owner rule:** give a downloadable handoff for anything built.

## Built: 081e (this session)
- New `lib/engine/page-date.ts`: reads a date from page details, then from the first 2,500 characters of text ("3 days ago", "yesterday", "Dec 9, 2026", "8 December 2026", "2026-12-07"). Future dates and dates before 2015 are ignored.
- `app/admin/test-niches/everywhere-actions.ts`: results with no date are opened (1 credit each, up to 8 per source, was 4) and the date is read; rows say where the date came from (post date, link date, page date) or "date unknown"; the summary says how many pages were opened and dated.
- `everywhere.tsx`: help line mentions the credit cost.
- Test page only. Nothing is saved. The main research is unchanged.
- **Tests:** 6 new tests for the date reader pass when run alone with Node. The full suite, type check and Vercel build were NOT run by me. Live search not tried.
- Note `docs/features/081e-read-dates-from-pages.md`.

## Already on main before 081e: 081d (commit 7013450)
Read from the code; not run by me.
- 7-day rule on the test page: older posts are left out and counted.
- Posts already in the database (same link) are skipped and counted.
- Customer wording searched: `i need a ...`, `looking for a ...`, `who knows a ...`.
- Only likely requests and Unclear posts are shown; rejected ones are counted, not shown.
- A Retry button appears for any source that did not finish.

## Built earlier: 081c, 081b, 081a
- 081c (698a11d): X exact phrase first, then the thing wanted, then with "Portharcourt"; web results must contain the phrase.
- 081b (35adf9d): one term across X, TikTok, Instagram, Reddit, Facebook, forums, other websites; view only.
- 081a (9e5540e): `/admin/test-niches`, one X search per tap for 8 niches.

## Test results before 081c (plumber searches)
- Almost all results were adverts, jobs or other places. X returned 0 in Search everywhere. One job advert was wrongly shown as "Looks like a request".
- In the pasted results of this session there was no real customer request. Sellers use the same phrases ("Need a plumber? Call us").
- Facebook, Forums and Other websites did not finish; cause not known. Retry button added in 081d.

## Since Handoff 52: the rejected Instagram posts
- 854 rejections were marked "no clear request" by a word check; the AI never read them. Text was not saved.
- Fewer than 175 of 698 comments and none of 156 captions were reviewed afterwards. Nearly all read were rightly rejected. 3 moved to Unclear.

## Instagram change (approved, not built)
1. Save the text and username of every rejected Instagram post (database only, never the repo).
2. Send comments that ask about price, place or how to get something to the Unclear list instead of rejecting them.

## Decisions made with the owner (follow these)
1. Every source gets the same intent and city scan.
2. Clear and Port Harcourt: shown to users. Clear and another city: saved, hidden. Unclear: the owner's Unclear list.
3. A post naming more than one city: the AI decides; it is not rejected.
4. Onboarding stays Port Harcourt only for now.
5. Test other niches to see whether real leads exist.
6. The daily credit cap is on; added credits are for today only (080).
7. **13 December:** accept posts up to 7 days old, reject older, never save the same post twice. Results with no date are opened and scraped to get the real date. Built on the test page first.

## Build plan
| No. | What | Status |
|---|---|---|
| 079a, 079b, 080 | City rule; Market Square; daily cap | Built; tests pass at the time; live not checked |
| 081a to 081c | Test niches page and Search everywhere | Built; live search not checked |
| 081d | 7-day rule, dedupe, customer wording, Retry (test page) | On main; read, not run by me |
| 081e | Read real dates from pages (test page) | Pushed this session; 6 new tests pass alone; build not seen |
| 081 | Other niches and other states | Niche trials only; other states not started |
| 076 part 2 | Daily 5 new searches | On branch `076-window-7days`, not on `main` |

## Open items
- Move the main research to the 7-day rule (needs owner "go").
- Website share 25% or 50%.
- Trial searches must end in "Port Harcourt", so other states cannot be tested without a code change.
- Check onboarding and settings cannot pick another city.
- Category Other, alert channel, 24 hour rule versus 28 day lead life.
- **Before launch:** replace the Clerk secret key that is in the public repo.

## For the next AI agent
- App: finds fresh requests from real people in Port Harcourt and alerts users by category.
- Repo `jahswill604/leadnest2`, branch `main` (public). Site https://leadnest2-lk9j.vercel.app. Supabase ref `ppnarptiwftdgkwstklt`. Never touch the owner's other Supabase projects.
- Stack: Next.js 15, Clerk, Supabase, Vercel, Firecrawl (8-key pool), Groq.
- Owner: Clyde, iPhone only, dictates messages. Plain words, short answers.
- Rules: one small chunk at a time; say what you will build and wait for "go"; push to `main`; feature note, `HANDOFF.md` and a downloadable handoff after every feature. Never claim a test or build that was not run. No lead names, handles or phone numbers in the repo. Never ask for secret keys in chat.
