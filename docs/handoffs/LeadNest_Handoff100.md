# LeadNest HANDOFF 100 (15 December 2026, updated)

Follows Handoff 99. Feature 100: Contacted, Not relevant (hide with Undo), Reply on X, plus the owner's answers below. Feature note: `docs/features/100-contacted-hide-reply-on-x.md`.
Owner rules unchanged (see `HANDOFF.md`, which still points to Handoff 97; read 97, then 99, then this file).

## Live (pushed to main)
- Contact buttons mark the lead Contacted; the card dims.
- "Not relevant" hides a lead for that person only, with Undo.
- X leads with no phone get "Reply on X" and "Copy message".
- Contact email is set in `lib/site.ts` (`SITE.contactEmail`), so the Contact and Privacy pages can show it.

## Owner answers (15 December 2026)
- Billing provider for Pro: Paystack.
- Contact email: given and set (see above).
- Scans: every 24 hours plus his manual button (public text is true).
- Still needed: the Pro price in naira, whether Pro has a niche cap, monthly or yearly, trial or not.
- Still needed from him, not in chat: a Paystack account, then the Paystack SECRET key added by him in Vercel as `PAYSTACK_SECRET_KEY` (never paste it in chat). Payments are built only after the price is decided and he says go.

## Owner to test on the phone (https://leadnest2-lk9j.vercel.app, private tab)
1. Tap WhatsApp or Call on a lead; reload: the card is dimmed and says Contacted, and it is in Saved.
2. Tap Not relevant: the card goes, a toast shows Undo. Reload: it stays gone. Tap Undo on another one: it comes back.
3. On an X lead with no phone: Reply on X opens X with the reply box and the message filled in; Copy message says Copied.
4. Open Contact and Privacy: the email shows.

## Next (one chunk per turn)
1. Locked niche panel, new Settings page, Delete account.
2. New Home page.
3. Email alerts, then WhatsApp and Telegram.
4. Pro payment with Paystack (needs price, the owner's Paystack account and key in Vercel).

## Still open for the owner
Roll the Clerk secret key and make the Clerk Production instance (needs his own domain); lawyer review of Privacy and Terms; phone test.

## Undo
In Vercel promote the deployment of the commit before feature 100 (the Handoff 99 commit). `hidden_leads` can stay.
