# 095 Lead cards and Saved leads

Built on 094, merged in pull request #1. Owner request (2026-12-14): professional cards; a Save; Call when there is a number; a WhatsApp button when the post says WhatsApp; the poster's profile when we have one.

## Card (`components/LeadCard.tsx`, `components/lead-card.css`), used by the feed and by Saved
- Top: category icon, category, age and where it was found (e.g. Market Square Africa), freshness badge, bookmark Save button.
- Then the post, detail tags (area, budget, Urgent, poster), then buttons.
- Buttons follow the owner rules in `lib/engine/contact-buttons.ts`: number + "WhatsApp" = green WhatsApp button; number + "call" or no word = Call; both = both. Links to the post and to the profile sit on a second row.
- NEW: a Nigerian number written in the post text counts when the contact field has none (`phoneInText`).
- NEW: if the contact field holds the post address, it is not shown as a "profile".
- No number: the profile becomes the main button.
- Buttons are 44 to 52 px tall, links that leave the app open in a new tab and say so to screen readers.

## Save
- `app/dashboard/lead-actions.ts`: `setSaved`, `setLeadStatus`. Uses the existing `saved_leads` table (one row per person and lead; statuses saved, contacted, won, lost). No migration. Checked on 2026-12-14: the table exists on the live project with row level security on and 0 rows.
- `components/SaveButton.tsx`: updates at once, goes back with a short message if the save fails.
- Saved page (`app/dashboard/saved`): list with status filter (hidden when only one status exists) and `components/StatusPicker.tsx`. The Saved tab is back in `lib/app-nav.ts`.
- Saved leads vanish when the lead expires (28 days) because the table cascades on delete.

## Shared code
- `lib/lead-view.ts`: Lead type, age, freshness, source name, statuses. The feed no longer has its own copy.
- The old `.fv-card` styles are removed. `components/lead-actions.css` is no longer used (it could not be deleted with the GitHub tool; delete it by hand).

## Checked
- `tsc --noEmit` clean; `npm test` 248 pass (4 new tests for numbers in text and profile guard); `next build` passes in a scratch copy with the Google font stubbed; cards rendered with sample data for WhatsApp, Call, profile-only and no-contact leads and the buttons were correct. Vercel production build of the merge: READY.
- NOT checked: on a phone, a real tap on Save against Clerk and Supabase.
