# LeadNest HANDOFF 103 (15 December 2026)

Follows Handoff 102. Feature 103: lead detail page, three-dot menu, ready-to-send messages. Feature note: `docs/features/103-lead-detail-page.md`.
Read order for a new agent: `HANDOFF.md` (rules; it still points to Handoff 97), then Handoff 97, 99, 100, 101, 102, this file.

## State
- Feature 101 (pull request #12) and feature 102 (Home page, pull request #13) are merged into `main`.
- Feature 103 is on branch `103-lead-detail-page`, pull request #14 (https://github.com/jahswill604/leadnest2/pull/14), NOT merged. Two commits: the first build (Vercel build READY on that commit), then 103b (this rebuild of the messages and tips).
- NOT run: `tsc --noEmit`, `npm test` as a whole, the Vercel build of 103b. RUN: `lead-replies.test.ts` (7 tests) with Node on a copy; all pass. `lead-intent.test.ts` was not run.
- Pull request #15 (`098-pro-dashboard`, "099: Free accounts follow 1 niche") has merge conflicts and is an older copy of work already on `main` (plan limit from the database, admin always Pro, locked niche panel). Recommendation: close it. Do not resolve the conflicts: it adds `lib/plan.ts` next to `lib/plans.ts` and ignores the database plan, so a Pro account would be capped at 1 niche. The owner has not said "close 15" yet.

## What the owner asked for (15 December, by voice)
A lead detail page that opens when a lead is tapped: the lead intent, the exact post, and the message to copy and send, based on the lead. A post gets a reply as a comment and a message for when the DM is open. Best practice. "Not relevant" off the card into a three-dot menu, and also on the detail page. Best practice wins if his idea is not it.

## What 103b changed (the owner said "recreate the detail page")
1. Messages are ready to send. No [brackets]. Name and one line about what he does are optional and only added when typed (kept on his phone).
2. Three messages for a public post: comment, comment if their messages are closed, private message. One message for a Market Square request.
3. Best practice changes with the lead (urgent, old or fresh, public post or listing, number or no number).
4. "I contacted them" button for replies sent outside the page. Note: it also puts the lead in Saved (existing behaviour of feature 100).
5. Unchanged from the first build: header with three dots, intent line, exact post, Save, Back to leads, "no longer available" page.

## Owner to check (phone, https://leadnest2-lk9j.vercel.app after merge; the preview may need a Vercel sign-in and may not load leads)
1. Tap a lead: the page opens. Back returns to the feed.
2. Read the messages. Do they sound right for the lead? Tell the agent which wording to change.
3. Copy works. Reply on X opens X with the comment typed. WhatsApp opens with the message typed (leads with a number only).
4. Three dots on a card: Not relevant hides it, Undo brings it back. Same on the detail page.
5. Does the "What they want" line read right on real leads? It comes from keywords, not AI.

## Limits to know
- Intent is keyword rules. A post that matches no rule says "Asking for help or a quote".
- Message wording is fixed templates, the same for every niche.
- If `hidden_leads` was never created in Supabase, hiding fails (see Handoff 101). Apply `20261215020000_hidden_leads.sql` first.
- Unused after this change: `drafts()` and `hasHoles()` in `lead-intent.ts`, `components/ReplyOnX.tsx`, `.lc-hide` in `contacted-099.css`.

## Next (one chunk per turn)
1. Merge #14 after the phone check; close #15 if the owner agrees. Then run `tsc --noEmit` and `npm test`.
2. Email alerts, then WhatsApp and Telegram (the owner chooses the email provider and adds the key in Vercel himself, never in chat).
3. Pro payment with Paystack (price in naira, niche cap, monthly or yearly, trial or not; then his Paystack account and `PAYSTACK_SECRET_KEY` in Vercel).
4. Update `HANDOFF.md` to point to the newest handoff (it still says 97).

## Still open for the owner
Roll the Clerk secret key and make the Clerk Production instance (needs his own domain); lawyer review of Privacy and Terms; check that `.env.production` holds no secret.

## Undo
Do not merge pull request #14, or promote the deployment of the commit before it in Vercel. No database change.
