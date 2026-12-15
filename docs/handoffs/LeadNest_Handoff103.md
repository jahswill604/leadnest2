# LeadNest HANDOFF 103 (15 December 2026)

Follows Handoff 102 (new Home page; check whether its pull request was merged). Feature 103: lead detail page, three-dot menu, message drafts. Feature note: `docs/features/103-lead-detail-page.md`.
Read order for a new agent: `HANDOFF.md` (rules), then Handoff 97, 99, 100, 101, 102, this file. `HANDOFF.md` still points to 97.

## State
- Feature 101 (locked niche panel, regrouped Settings, Delete account) is merged (pull request #12).
- Feature 102 (Home page) is on branch `102-home-page`; check if it is merged.
- Feature 103 is on branch `103-lead-detail-page`, pull request opened, NOT merged. Nothing was compiled or tested. Run `tsc --noEmit` and `npm test` first (new tests are in `lib/engine/lead-intent.test.ts`).

## What changed for the owner
1. Tap the category line or the post text on a card: the lead detail page opens.
2. The detail page shows: what they want, their exact post, a public comment to copy, a private message (DM or WhatsApp) to copy, a short best practice list, and Save.
3. "Not relevant" is no longer a button on the card. It is behind the three dots (card header and detail page), with Undo.
4. Reply on X and Copy message moved from the card to the detail page.
5. The owner types his name and one sentence about what he does once; they are kept on his phone and fill every message. Until then the messages show [brackets].

## Owner to check (phone, https://leadnest2-lk9j.vercel.app after merge)
1. Tap a lead: the page opens. Back goes to the same place in the feed.
2. Three dots on a card: Not relevant hides it, Undo brings it back.
3. On the detail page, fill the two lines: both messages update. Copy works. WhatsApp opens with the message filled in (leads with a number only).
4. An X lead: Reply on X opens X with the comment filled in.
5. Does the intent line (for example Looking to rent) read right on real leads? It is read from keywords, so tell me any that are wrong.

## Limits to know
- Intent comes from simple keyword rules, not AI. A post that matches no rule says "Asking for help or a quote".
- Message wording is fixed templates. If the owner wants better wording per niche, that is the next improvement.
- Unused after this change: `components/ReplyOnX.tsx`, `.lc-hide` in `contacted-099.css`.

## Next (one chunk per turn)
1. Email alerts, then WhatsApp and Telegram (needs an email provider chosen by the owner, key added by him in Vercel, never in chat).
2. Pro payment with Paystack (price in naira, niche cap, monthly or yearly, trial or not; then his Paystack account and `PAYSTACK_SECRET_KEY` in Vercel).

## Still open for the owner
Roll the Clerk secret key and make the Clerk Production instance (needs his own domain); lawyer review of Privacy and Terms; check that `.env.production` holds no secret.

## Undo
Do not merge the pull request, or promote the deployment of the commit before it in Vercel. No database change.
