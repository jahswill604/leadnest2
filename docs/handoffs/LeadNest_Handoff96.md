# LeadNest HANDOFF 96 (15 December 2026)

Follows 95. Feature 096: public pages redesign.

- Why: the 093 to 095 design work only reached the signed-in pages, so visitors saw the old site.
- Changed: new `app/public-v4.css` (loaded after `globals.css`), imported in `app/layout.tsx`; theme colour now #e4edff.
- What is new: light hero with signal rings, white engine card, pill buttons with a pressed feel, softer cards. No text or logic changed.
- Verified: Vercel preview build of ba1c6a5 READY.
- NOT verified: appearance on a screen or phone, tests, `tsc`.
- Undo: in Vercel promote the deployment of commit f7f823e.
- HANDOFF.md still points to 95; point it here next turn.

Next: owner checks home, pricing, FAQ, sign-up and the feed on the iPhone and sends screenshots. Open items from 95 (Clerk secret key, Clerk production, contact email, scan timing, legal review) still stand.
