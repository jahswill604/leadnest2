# LeadNest Handoff 41 (2026-12-13)

Repo `jahswill604/leadnest2`, branch `main`. Supabase `leadnest` (ref `ppnarptiwftdgkwstklt`). Follows Handoff 40.

## Built (feature 072)
Owner rule: nothing found on Market Square or X is thrown away because the strict rules said no. Doubtful posts go to `/admin/unclear` with a reason.

Data (done in the database): 312 saved Market Square pages never listed were added as unclear (14 older than 28 days skipped). 102 earlier X rejections of the doubt kind (no clear request, no clear first-person request, points at a picture, joined excerpts, general comment, too weak or too old) were added as unclear; their text was never stored, so `post_text` says to open the link and `posted_at` comes from the X post id. Noise rejections (reposts, bots, job posts, adverts, sellers, not Port Harcourt, no profile, memes, about 160) were not added. Unclear now holds 673 posts.

Code (pushed, build not run): `lib/engine/held.ts` (new), `lib/engine/runner.ts`, `lib/engine/social-run.ts`. Note: `docs/features/072-keep-doubtful-in-unclear.md`.

## Open
1. Rest of the 28 day X check (Firecrawl credits ran out; refresh about 12 hours after 2026-12-13 06:00 UTC).
2. Check the Vercel build of 072 and the next Market Square and X rounds in Activity.
3. Unclear page has no filters or ranking (newest 200 only). A proposal is waiting for owner approval.
4. HANDOFF.md index and notes for 068 to 070c still to write.

The full downloadable handoff is `LeadNest_Handoff41.md` in the chat.
