# 011 Owner decisions on alerts, lead strength and freshness (step 3 of onboarding)
Date 2026-12-11. Owner decisions, dictated by Clyde. Supersedes parts of feature 009.

## The decisions
1. **Alerts go to two places.** Every alert is shown inside the LeadNest app (dashboard notification, always on, cannot be turned off) AND sent to the user's preferred place (email now; WhatsApp and Telegram later).
2. **Only hot or hot-and-warm leads. Cold leads are never shown or alerted.** The owner first said "only hot", then said "hot and warm is okay". The user picks Hot only or Hot and warm. The "All leads" option was removed. Default is Hot and warm.
3. **Freshness window is now up to 28 days, not 14.** "Any lead within 28 days is fine." This replaces the old 14-day rule everywhere.

## What was changed now (code)
- `components/OnboardingWizard.tsx`, step 3 of 3: temperature has two options (`hot_warm` default, `hot`); window has three (28 default, 14, 7); alerts section shows an "In the LeadNest app, Always on" card, a tickable Email card, and greyed WhatsApp and Telegram. Old drafts holding `all` or other values are ignored.
- `components/onboarding-fields.css`: added `.choice-fixed` (non-clickable card).

## NOT done yet (tracked as chunk 14b in BUILD_PLAN, do it before chunk 15)
The 28-day decision touches more than onboarding. Still saying or enforcing 14 days:
- Database: `profiles.window_days` check allows only 1 to 14; the `leads` read policy (RLS) only shows rows from the last 14 days. Both need a migration to 28. Chunk 15 cannot save `window_days = 28` until this is done.
- Public copy: Home, How it works, FAQ, About, Privacy, Terms, hero panel and `lib/site.ts` (STEPS, FAQS) say 14 days. Also `lib/site.ts` TEMPS says Cold is "Hidden by default"; it should say cold leads are never shown.
- Docs and lead rules: updated in this commit in HANDOFF.md and BUILD_PLAN.md (28 days, no cold leads).
- Lead engine (chunks 24 to 28, later): keep leads for 28 days; reject cold leads (score below 50) instead of showing them.

## Later work this creates
- In-app notifications need a new table (for example `notifications`: user_id, lead_id, created_at, read_at) with RLS, plus a bell and unread count in the dashboard. Added to chunk 32 in BUILD_PLAN. No database change is needed for the preference itself because in-app is always on; `alert_preferences` only stores email, whatsapp, telegram.
- Matching (chunk 31) uses `profiles.temperature` (`hot` or `hot_warm`; the DB still allows `all` but the app never writes it).

## Assumptions made (owner may correct)
- The dictation was unclear on whether users still choose Hot only vs Hot and warm. I kept both options, default Hot and warm.
- I kept the 7 and 14 day options under 28 so a user can narrow the window. Easy to remove if the owner wants a fixed 28 days.

Owner must do: open the Vercel preview on iPhone, go to step 3, and check the three questions. Send the Vercel log if the build fails.

Next: chunk 14b (change 14 to 28 days in the database and public copy), then chunk 15.
