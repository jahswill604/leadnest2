# LeadNest HANDOFF 133 (17 December 2026): feature 136, public lead preview

Read after Handoff 132. Feature note: `docs/features/136-public-lead-preview.md`.

## State
Branch `feature/public-lead-preview` (from main a61fa61). NOT merged, production unchanged.

## Checked (17 December, local)
- `npm test` 357 of 357. `npx tsc --noEmit` clean.
- `next build` passes (Google Fonts swapped out in a throwaway copy only; the workspace blocks it).
- Local run with a stand-in database and dummy Clerk keys: cards, empty and error states; no contact, name, link or id in page or API; POST 405; dashboard, onboarding, admin closed when signed out; no sideways scroll at 360, 390, 768, 1280.
- NOT tested: real sign-up, sign-in, signed-in dashboard, real cards on a Vercel preview.
- No lint setup exists in the repo.

## Owner steps
1. Vercel > leadnest2 > Settings > Environment Variables: add `SUPABASE_SERVICE_ROLE_KEY` for Preview, then redeploy the branch.
2. Open the preview, check the cards, sign up, sign in.
3. Only then merge.

## Open points
- Public pages say "free", but onboarding gives a 14 day trial and the dashboard closes when it ends. Owner to decide the words.
- The Clerk secret key is still in the public repo (`.env.production`). Replace it.
