# LeadNest HANDOFF 100 (15 December 2026)

Follows Handoff 99. Feature 100: Contacted, Not relevant (hide with Undo), Reply on X. Feature note: `docs/features/100-contacted-hide-reply-on-x.md`.
Owner rules unchanged (see `HANDOFF.md`, which still points to Handoff 97; read 97, then 99, then this file).

## Live (pushed to main)
- Contact buttons mark the lead Contacted; the card dims.
- "Not relevant" hides a lead for that person only, with Undo.
- X leads with no phone get "Reply on X" and "Copy message".

## Owner to test on the phone (https://leadnest2-lk9j.vercel.app, private tab)
1. Tap WhatsApp or Call on a lead; reload: the card is dimmed and says Contacted, and it is in Saved.
2. Tap Not relevant: the card goes, a toast shows Undo. Reload: it stays gone. Tap Undo on another one: it comes back.
3. On an X lead with no phone: Reply on X opens X with the reply box and the message filled in; Copy message says Copied.

## Next (one chunk per turn)
1. Locked niche panel, new Settings page, Delete account.
2. New Home page.
3. Email alerts, then WhatsApp and Telegram.
4. Pro payment, after the owner decides price and provider.

## Undo
In Vercel promote the deployment of the commit before this one (the Handoff 99 commit). `hidden_leads` can stay.
