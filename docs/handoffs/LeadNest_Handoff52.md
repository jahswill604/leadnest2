# LeadNest Handoff 52 (13 December 2026, 079a, 079b, 080 and the niche test)

This replaces Handoff 51. Read "For the next AI agent" at the bottom first.

## What is next and what has been done

**Next, in this order:**
1. **Owner:** add credits (tap "Add 200" twice), then start a research. This runs the 12 niche searches.
2. **Read the results** of the niche searches (`sources` where `origin = 'niche-test'`, and the live log).
3. **Owner decision:** lower the website share of daily credits from 50% to 25% (see "Findings"). Recommended.
4. **Proposed:** keep the text of rejected Instagram posts, so rejections can be checked.
5. Then: lead detail and Save, Saved page, alerts, more sources.

**Done since Handoff 51:**
- **079a** (pushed, Vercel build ready): one city rule for X, Instagram, TikTok, Reddit, Facebook and websites.
- **080** (pushed, Vercel build ready): daily credit cap back on; added credits are for today only.
- **079b** (pushed): the two-city rule now covers Market Square.
- 12 niche test searches added to the database (not yet run).
- Tests run for the first time: 130 of 130 pass. One stale test was fixed.

## What was built
- **079a:** a post naming any known Nigerian city is accepted. Clear and Port Harcourt: shown to users. Clear and another city: saved under that city, hidden. Unclear: Unclear list. No city named: rejected.
- **079b:** note `docs/features/079b-market-square-two-cities-and-niche-test.md`.
- **080:** note `docs/features/080-daily-cap-on-bonus-today-only.md`.

## Findings (checked 13 December, about 16:30 UTC)

### Is the system broken?
No fault was found in the parts checked. New quality leads are scarce, and several limits make them scarcer.
- Port Harcourt clear leads posted in the last 7 days: 23. Real examples: apartment wanted, photographer and DJ for Christmas, shoe and clothing vendors.
- The last new Port Harcourt clear lead was found on 12 December at 21:24 UTC.
- Only two recent Port Harcourt rejections that still have text looked like requests (a seller and a job advert). Both were correctly refused.
- **This check is limited.** 854 Instagram rejections in 48 hours kept no text, so nobody can tell whether any were real requests. Older held X posts also have no text.

### Why leads are scarce
- Only posts from the last 24 hours become clear leads.
- X had **0 credits left** today: half the day's total is reserved for websites (222 used of 565), and X and Instagram together had used 607.
- In the last 7 days no lead came from the other websites (25 searches on trial, 120 dead). Market Square, which shares that half, is a main source of leads.
- The day's own allowance is falling as keys empty: 178 on 12 December, 131 on 13 December.
- "Other platforms ran 0 searches" is explained: only 3 Instagram searches exist. There are none for Reddit, TikTok or Facebook, and automatic writing of searches is off.

### Not tested
- A separate live X search from the chat failed: that Firecrawl connection was out of credits. So there is no result yet for other niches.

## Decisions made with the owner (follow these)
1. Every source gets the same intent and city scan.
2. Clear and Port Harcourt: shown to users. Clear and another city: saved, hidden. Unclear: the owner's Unclear list.
3. A post naming more than one city: the AI decides; it is not rejected.
4. Onboarding stays Port Harcourt only for now.
5. Test other niches to see whether real leads exist.
6. The daily credit cap is on; added credits are for today only (080).

## Build plan
| No. | What | Status |
|---|---|---|
| 077, 078 | Check wording; other-city X posts | Built; tests pass |
| 079a | One city rule, all sources but Market Square | Built; tests pass; live behaviour not checked |
| 079b | Two-city rule for Market Square | Built; tests pass; live behaviour not checked |
| 080 | Daily cap on, bonus today only | Built; tests pass; screen not checked |
| 081 | Other niches and other states | Niche trials added for Port Harcourt; other states not started |
| 076 part 2 | Daily 5 new searches | On branch `076-window-7days`, not on `main` (not reviewed here) |

## Open items
- Website share 25% or 50%.
- Trial searches must end in "Port Harcourt", so other states cannot be tested without a code change.
- Check onboarding and settings cannot pick another city (not checked).
- Category Other, alert channel, 24 hour rule versus 28 day lead life.
- **Before launch:** replace the Clerk secret key that is in the public repo.

## For the next AI agent
- App: finds fresh requests from real people in Port Harcourt and alerts users by category.
- Repo `jahswill604/leadnest2`, branch `main` (public). Site https://leadnest2-lk9j.vercel.app. Supabase ref `ppnarptiwftdgkwstklt`. Never touch the owner's other Supabase projects.
- Stack: Next.js 15, Clerk, Supabase, Vercel, Firecrawl (8-key pool), Groq.
- Owner: Clyde, iPhone only, dictates messages. Plain words, short answers.
- Rules: one small chunk at a time; say what you will build and wait for "go"; push to `main`; feature note, `HANDOFF.md` and a downloadable handoff after every feature. Never claim a test or build that was not run. No lead names, handles or phone numbers in the repo. Never ask for secret keys in chat.
