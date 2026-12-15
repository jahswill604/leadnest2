# Feature 100: Contacted, Not relevant (hide), Reply on X (15 December 2026)

Table `hidden_leads(user_id, lead_id, created_at)`, primary key (user_id, lead_id), row level security: a person reads, adds and deletes only their own rows. Migration `20261215020000_hidden_leads.sql`.

- Contacted: tapping Call, WhatsApp or the profile button (the main buttons) opens the link and calls `markContacted`. It reuses `saved_leads.status = 'contacted'`: a lead that is not saved yet is added as contacted; a saved one becomes contacted; won and lost are kept. The card dims and says Contacted. Open point for the owner: a contacted lead also appears in Saved, so its bookmark shows filled after a reload.
- Not relevant: a button in the card's bottom row (feed only, `showHide`). The card disappears at once, a toast with Undo shows for 7 seconds. The feed leaves out hidden leads for that person. A failed read of `hidden_leads` means nothing is hidden. There is no screen yet to see or restore hidden leads after the toast is gone.
- Reply on X: for a lead whose source is X and that has no phone number, a "Reply on X" button opens `x.com/intent/post` as a reply to that post with a short message filled in, plus "Copy message". It needs the post address to contain `/status/<number>`. No phone number or other contact is ever looked up.
- Files: `components/ContactLink.tsx`, `HideButton.tsx`, `ReplyOnX.tsx`, `contacted-099.css`, `LeadCard.tsx`, `app/dashboard/lead-actions.ts`, `app/dashboard/page.tsx`.
- Not checked: `tsc --noEmit` and `npm test` (the Vercel build is the type check), the look on a phone, X's reply box opening with the text filled in.
