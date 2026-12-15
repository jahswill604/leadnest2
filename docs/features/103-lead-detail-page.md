# Feature 103: lead detail page, three-dot menu, message drafts

Branch `103-lead-detail-page`. No database change (uses `leads`, `saved_leads`, `hidden_leads`).

What the owner asked (dictated, 15 December 2026): a page you open by tapping a lead; on it the lead intent, the exact post, the message to copy (a comment reply and a DM if DMs are open), best practice, and the way to hide irrelevant leads. On the card, hiding goes behind a three-dot menu.

Best practice used: the card keeps only the quick actions (Call or WhatsApp, links, Save) and a tap target to open the lead; a rare action that removes something (Not relevant) goes in an overflow menu, with Undo, on the card and on the detail page. Writing replies is slower work, so it lives on the detail page.

## Files
- `app/dashboard/lead/[id]/page.tsx`: the page. Order: back, header (niche, age, source, HOT/WARM/COLD, three dots), What they want, Their post, Message to send, Before you send, Save. A lead that RLS hides (older than 28 days, taken down) or a bad id shows "This lead is no longer available". A lead the person already hid shows a note and the menu says "Show this lead again".
- `lib/engine/lead-intent.ts`: `leadIntent()` reads the intent from the words of the post (rent, buy, repair, hire, recommend, general; first rule wins; no AI call). `drafts()` writes the comment and the DM. `hasHoles()`.
- `lib/engine/lead-intent.test.ts`: tests for the above.
- `components/MessageDrafts.tsx`: two fields (name or business, one sentence about what you do) saved in the phone's localStorage, two drafts with Copy, Send on WhatsApp (number in the post only, message pre-filled), Call, Show profile (all mark the lead Contacted), Reply on X (message pre-filled), or Open the post to comment. Brackets stay visible until the two fields are filled, with a warning.
- `components/HideButton.tsx`: now the three-dot menu (was a "Not relevant" button). Props `detail`, `initiallyHidden`.
- `components/LeadCard.tsx`: the category line and the post text link to the detail page ("Open lead"); the menu sits in the header; Reply on X and Copy message left the card.
- `components/BackLink.tsx`, `components/lead-detail-103.css`.

## Notes
- The comment draft never includes the budget or a phone number. The DM mentions the budget only when the post gave one.
- `components/ReplyOnX.tsx` is no longer used. I did not delete it (nothing was compiled, so I could not check that nothing else imports it). `.lc-hide` in `contacted-099.css` is also unused.
- The status picker (Saved page) is not on the detail page.

NOT run: `tsc --noEmit`, `npm test` (including the new tests), the Vercel build, any phone test.
Undo: do not merge the pull request, or promote the deployment of the commit before it. No database change.
