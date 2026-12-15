# LeadNest HANDOFF 101 (15 December 2026)

Follows Handoff 100. Feature 101: locked niche panel, regrouped Settings, Delete account. Feature note: `docs/features/101-locked-niche-settings-delete.md`.
Read order for a new agent: `HANDOFF.md` (rules), then Handoff 97, 99, 100, this file. `HANDOFF.md` still points to 97.

## State
- Feature 100 (Contacted, Not relevant with Undo, Reply on X) is on `main`. The migration `20261215020000_hidden_leads.sql` is in the repo; I did NOT check that it was applied in Supabase. If Not relevant fails on the phone, apply it first.
- Feature 101 is on branch `101-locked-niche-settings-delete`, pull request opened, NOT merged. Nothing was compiled or tested (no checkout; the Vercel preview build is the first check).

## What 101 does
1. Locked niche panel: free person taps a second niche, a panel offers Switch or See Pro. Last niche cannot be removed.
2. Settings regrouped: Account, Lead preferences, Plan, Support and legal, Sign out, Delete account.
3. Delete account: type DELETE, server deletes the person's rows then the Clerk user. Owner account is refused.

## Owner to check (phone, https://leadnest2-lk9j.vercel.app after merge; the PR preview may ask for Vercel sign-in)
1. Free account, Edit preferences, tap a different niche: the panel shows. Switch changes it. Keep leaves it. See Pro opens the plan card.
2. Settings shows the new order and the four links work.
3. With a throw-away account (not the owner): Delete account, type DELETE, the account is gone and sign-in no longer works.

## Next (one chunk per turn)
1. New Home page.
2. Email alerts, then WhatsApp and Telegram.
3. Pro payment with Paystack (owner still to give price in naira, niche cap, monthly or yearly, trial or not; then his Paystack account and `PAYSTACK_SECRET_KEY` in Vercel).

## Not built from Handoff 97 section 6
Instant-save settings with a "Saved" toast and an Alerts group (no alerts exist yet).

## Still open for the owner
Roll the Clerk secret key and make the Clerk Production instance (needs his own domain); lawyer review of Privacy and Terms. Note: `.env.production` is committed to the repo; check it holds no secret.

## Undo
Do not merge the pull request, or promote the deployment of the commit before it in Vercel. No database change.
