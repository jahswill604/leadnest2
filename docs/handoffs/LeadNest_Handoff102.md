# LeadNest HANDOFF 102 (15 December 2026)

Follows Handoff 101. Feature 102: new Home page. Feature note: `docs/features/102-home-page.md`.
Read order for a new agent: `HANDOFF.md` (rules), then Handoff 97, 99, 100, 101, this file. `HANDOFF.md` still points to 97.

## State
- Feature 101 (locked niche panel, regrouped Settings, Delete account) is merged into `main` (pull request #12). Not yet phone-tested by the owner.
- Feature 102 is on branch `102-home-page`, pull request opened, NOT merged. Nothing was compiled or tested (Vercel preview build is the first check).

## Owner to check
1. Home page on the phone: headline, example lead (marked Example lead), three steps, Free and Pro cards (Pro: Coming soon, no price), three questions, closing band.
2. Say if the removed sections (niches, score card, lead rules, sources) should come back, or move to /how-it-works.
3. Decide: header with only the logo and Sign in on every public page, or leave it.

## Next (one chunk per turn)
1. Email alerts (sender service, a record of what was sent, a scheduled job). Needs an email provider chosen by the owner (for example Resend) and its key added by him in Vercel; never in chat.
2. WhatsApp and Telegram alerts.
3. Pro payment with Paystack (owner to give price in naira, niche cap, monthly or yearly, trial or not; then his Paystack account and `PAYSTACK_SECRET_KEY` in Vercel).

## Still open for the owner
Roll the Clerk secret key and make the Clerk Production instance (needs his own domain); lawyer review of Privacy and Terms; check that `.env.production` holds no secret.

## Undo
Do not merge the pull request, or promote the deployment of the commit before it in Vercel. No database change.
