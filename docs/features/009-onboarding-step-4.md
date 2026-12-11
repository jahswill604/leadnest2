# 009 Onboarding last step: temperature, window, alert channels (chunk 14)
Date 2026-12-11. Commit: `a2cafb2` (later changed by feature 010, which removed the business step and made this **step 3 of 3**).

What was made: the last wizard screen. Three questions: lead temperature (Hot only, default; Hot and warm; All leads), freshness window (Last 7 days or Last 14 days, default 14), and alert channels (Email as a tickable card, default on; WhatsApp and Telegram greyed with a "Coming soon" badge). If Email is unticked a line says leads still show in the dashboard. A note says saving is built next, and there is no Finish button yet.

Files: `components/OnboardingWizard.tsx`, `components/onboarding-fields.css` (`.checkbox`, `.choice-soon`, `.choice-title`, `.wizard-note`).

Decisions and why:
- Values match the database exactly: `temperature` is hot, hot_warm or all; `window_days` is 7 or 14 (the DB allows 1 to 14; the app only offers 7 and 14).
- Window defaults to 14. Temperature defaults to hot.
- Email destination is not asked: it will be the account email from Clerk, filled at save time in chunk 15.
- `alert_preferences.min_score` keeps its default of 80. Matching (chunk 31) should read `profiles.temperature`.
- Disabled channels are `div`s with `aria-disabled`, so they cannot be activated.
- No Finish button until saving works. Chunk 15 adds it.

Next: chunk 15 (save to Supabase, Finish button, redirects).
