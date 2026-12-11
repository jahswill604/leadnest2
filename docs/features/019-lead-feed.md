# 019 Chunk 19, lead feed (filtered by the user's niches)
Date 2026-12-11. Commits `b63dca1` (feed), `4e4f89f` (copy and first note), plus the docs commit that follows them.

What was made: the lead feed on `/dashboard`. A server component that reads `leads` with the signed-in user's Clerk token (RLS applies), then filters in code: (1) niche must match one of the user's saved niches (names compared with case and punctuation ignored, so `Real estate`, `real-estate` both match); (2) users who chose Hot only never see warm leads; (3) if the user chose neighborhoods, a lead shows when its area contains one of them or when the area is the whole city (`Port Harcourt`); (4) filter chips All, Hot, Warm (Warm chip hidden for Hot only users). The label shown (`effective()`) follows the lead's age, not only the stored label: up to 7 days hot, 8 to 14 days warm, older than 14 days is cold and not shown. So labels never go stale between daily runs.

Files added or changed: `app/dashboard/page.tsx` (rewritten), `components/lead-feed.css` (new, classes start with `lf-`: `lf-bar`, `lf-chip`, `lf-list`, `lf-card`, `lf-top`, `lf-badge hot|warm`, `lf-tag`, `lf-age`, `lf-text`, `lf-meta`, `lf-actions`, `lf-act`, `lf-note`; uses tokens `--line --surface --ink --muted --brand --brand-soft --brand-strong --cta`), `lib/site.ts` (STEPS detail, SCORE_PARTS, TEMPS, FAQS now describe the new freshness rules and scoring). `docs/DESIGN_SYSTEM.md` was not rewritten; the feed look is documented here and the owner has not changed the look.

What the user sees: a card per lead with a Hot or Warm badge, niche tag, age, the post text, area, budget, Urgent and poster, then buttons: call a phone number if one exists, open the poster's profile (X or Facebook), and View original post. Empty state when nothing matches. Contacts show only to signed-in users because the whole dashboard is signed-in only.

Decisions and why: filtering in code (not RLS) because RLS only knows the user id, not the niche list; matching by normalized text so it survives small naming differences; age drives the label so stale 'hot' leads cannot mislead; whole-city leads always show for users with neighborhoods so they do not miss leads.

Owner must do: open `/dashboard` on the phone after Vercel builds it and send a screenshot or the Vercel log if anything looks wrong (not run through `next build`; the AI has no network). Decide what to do with leads whose niche is `Other` (see 020).

Next: chunk 24 (auto reader for Market Square), then 25 to 28 (scoring in code, save, daily cron, delete after 28 days). Chunk 20 (lead detail, Save) and 21 (saved list) follow.
