# Feature 103: lead detail page

The dashboard cards are short. A lead opens on its own page, `/dashboard/lead/<id>` (`app/dashboard/lead/[id]/page.tsx`).

## The page, top to bottom
1. Header: category, age, source, HOT/WARM/COLD label, three-dot menu (Not relevant, with Undo; Show again if already hidden).
2. What they want: one line read from the words of the post (`lib/engine/lead-intent.ts`, keyword rules, no AI), plus area, budget, urgency, poster, score.
3. Their post: the exact text, the date, a link to the original.
4. Message to send (`components/MessageDrafts.tsx`, text from `lib/engine/lead-replies.ts`): ready to copy, no [brackets].
   - Public post (X, Facebook and others): a comment, a comment for when their messages are closed, and a private message (DM or WhatsApp).
   - Market Square request: one message.
   - Reply on X opens X with the comment typed. WhatsApp opens with the message typed (only when a number is in the post). Call and Show profile when we have them. These also mark the lead Contacted.
   - Optional: the person adds their name and one line about what they do (kept on the phone, localStorage). They are added to every message.
5. Best practice for this lead (`practice()`): changes with urgent, old or fresh, public post or listing, number or no number.
6. Save and "I contacted them" (`components/MarkContacted.tsx`).

## The cards
Category line and post text open the page. "Not relevant" is no longer a button: it is in the three-dot menu on the card header (`components/HideButton.tsx`). Reply on X and the extra links moved off the card.

## Rules kept
No contact is looked up or guessed. The budget is never in a public comment. No price or promise of results in any message. No database change (`hidden_leads` and `saved_leads` already exist).

## Tests
`lib/engine/lead-intent.test.ts` (intent rules), `lib/engine/lead-replies.test.ts` (messages and tips, 7 tests, run with Node and pass). The page and components were never compiled by the author of 103b; the Vercel build of the first commit was READY.

## Not used any more
`drafts()` and `hasHoles()` in `lead-intent.ts` (bracket version, replaced by `lead-replies.ts`), `components/ReplyOnX.tsx`, `.lc-hide` in `contacted-099.css`.
