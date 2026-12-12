# 049 Deletes that stay deleted, a stricter intent filter, and the 35 versus 41 answer

Date 2026-12-12. Commit: see the repo log (message starts with "049").

## What was made
- 11 low-intent leads deleted straight from the database (owner list plus 5 more found on review): movie wish, whipcare reply, @grok bot answer, holiday opinion, two ucyncakes cake adverts, NDC jacket, SATL announcement, Equal Stevia advert, "trustworthy plug" praise, and one Market Square lead whose item was only in a photo.
- New table `deleted_leads` (source_url primary key, service role only) and trigger `leads_skip_deleted` on `leads`: a lead whose link is on the list can never be stored again, whatever code tries. The 11 links are on it. The Advanced reset clears `rejected_items` but never this table.
- `app/admin/remove-leads.ts` is now the one way to remove leads: it writes the block list first, then deletes, then revalidates `/dashboard` and `/admin`. Used by the Delete button and by the Quality check Remove button.
- Intent filter (`lib/engine/intent.ts`): fixed a bug where `Price:`, `Size:` and `Flavour:` never matched (a `\b` after a colon). Added rules for announcements, praise or thank-you posts, WhatsApp-link adverts, and sellers asking the crowd ("Are you looking for..."). `social.ts` rejects AI accounts such as @grok.
- `/admin/leads` header now says how many leads users can see and how many are hidden in category Other.

## Why deleted leads came back (cause)
The old Delete only removed the row. The engine dedupes against stored leads and `rejected_items`; a deleted lead was in neither, so the next read of the same post saved it again. Also, no delete had actually run on the 9 posts the owner named: the Quality check button only existed from feature 047 and had not been pressed.

## Why admin showed 41 and users 35 (cause, checked in the database)
The feed shows only the categories a user picked at sign-up. The sign-up form has no category called Other, and every lead the engine cannot place goes to Other. Before cleanup: 43 stored, 7 in Other, 36 left (the owner saw 41 and 35 at an earlier moment; the gap was the Other leads each time). After cleanup: 32 stored, 6 in Other, 26 can be shown. No code bug in the feed query; `leads_read_fresh` row security lets all 43 through.

## Checked
- 22 intent tests pass (12 reject, 10 keep), run in the AI sandbox with Node 22 `--experimental-strip-types`. `tsc` and `next build` NOT run (sandbox has no network); Vercel builds on push.
- Database after cleanup: 32 leads, 11 blocked links.
- NOT run live: the new Delete button message, the blocked-link trigger on a real re-read.

## Decisions and why
- Delete first, block second, so a failed block never loses the record of what was deleted. Tradeoff: a deleted post can only come back if the owner removes its row from `deleted_leads`.
- Market Square leads were not judged by the intent filter (structured requests). One was removed by hand because no item was named. Dog and bread leads that name the item but not the breed or kind were kept.
- Category Other is NOT changed. See open question in the handoff: add onboarding categories or leave Other hidden.

## Owner must do
- Open `/admin/leads`, confirm the new header text, delete one test lead, and confirm it does not come back after the next research.
- Decide what to do with category Other (6 leads: massage x2, dog, photocards, parasol, gold).

## Next
Note number 050. Bring repo HANDOFF.md fully in line with the downloadable handoff (this feature rewrote it as a short index).
