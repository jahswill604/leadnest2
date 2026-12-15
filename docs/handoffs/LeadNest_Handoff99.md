# LeadNest HANDOFF 99 (15 December 2026)

Follows Handoff 97 and the 098 dashboard work. Feature 099: plans, Plan card, Pro waitlist. Feature note: `docs/features/099-plans-and-pro-waitlist.md`.
Owner rules are unchanged (see `HANDOFF.md`). NOTE: `HANDOFF.md` still points to Handoff 97; read this file after it. An earlier chat file called "Handoff 80" is this work with a wrong number; use 99.

## What is live (pushed to `main`, Vercel production READY)
- Free = 1 niche, Pro = any number, enforced in the database and the server. See the feature note.
- Settings has a Plan card. Free users can tap "Notify me when Pro opens" (saves to `pro_waitlist`). Pro cannot be bought yet.
- The owner account is always Pro.
- Scan timing: owner confirmed (15 December) that scans run every 24 hours, plus manual runs when he taps the button. The public text "every 24 hours" is true; no change needed.

## Owner answers still needed
1. Pro price, billing provider (Paystack or Flutterwave), Pro niche cap, trial or not. Until then the price is not shown.
2. Real contact email for `lib/site.ts`.
3. Roll the Clerk secret key (the old one is in the public repo, `.env.production`) and make a Clerk Production instance (needs an owned domain).
4. Lawyer review of Privacy and Terms.

## Build order for the rest of the owner's list (one chunk per turn)
1. Contacted and Hide buttons on the lead card (table `hidden_leads`, same row level security as `saved_leads`), plus "Reply on X" for X leads with no phone (opens the post's reply box with a short message, Copy message button, note that DMs may be closed). Needs a migration.
2. Locked niche panel ("Free includes 1 niche: Switch or See Pro") and the new Settings page (Handoff 97 section 6, includes Delete account with a confirm).
3. New Home page (Handoff 97 section 7).
4. Alerts: email first (needs a sender service, a table of what was sent, a scheduled job), then WhatsApp and Telegram. Keep the "coming soon" wording until built.
5. Pro payment: only after the owner answers item 1 above.

## Undo
In Vercel promote the deployment of commit `baa729b` (plan limit only) or `a50d421` (before any plan work). The database changes are additive; `pro_waitlist` and `profiles.plan` can stay.
