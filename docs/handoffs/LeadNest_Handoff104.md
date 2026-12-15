# LeadNest HANDOFF 104 (15 December 2026)

Follows Handoff 103. Feature 104: admin redesign and admin sign out. Read order for a new agent: `HANDOFF.md` (rules; it still points to Handoff 97), then Handoff 97, 99, 100, 101, 102, 103, this file.

## What was done
1. **Pull request #14 (feature 103, lead detail page) is merged into `main`** (merge commit `c29f822`). Not changed in this session.
2. **Pull request #16 (feature 104, admin redesign) is merged into `main`** (merge commit `ade417e`, built from commit `988222e`):
   - Desktop: navy sidebar with icons and four groups (Run, Leads, People, System), blue pill on the current page.
   - Phone: top bar, bottom tab bar (Engine, Leads, Users, Activity, More) and a "More" sheet (Test niches, Unclear intent, API keys, Settings, Back to app).
   - "Unclear intent" count badge, read in `app/admin/layout.tsx` (updates on a full page load, not on every tap).
   - Engine page: four number tiles (leads stored, waiting for you, credits today, web searches), control cards side by side.
   - Palette cleanup in `app/admin/admin.css`: only tokens from `app/tokens.css`; orange pulse, amber warm badge and bar removed.
   - Files: `app/admin/admin-nav.tsx`, `layout.tsx`, `page.tsx`, `control-panel.tsx`, `admin.css`.
3. **Admin sign out fix: NOT merged.** The admin had no account button, so the owner could not log out. A second commit on branch `104-admin-redesign` adds the Clerk `UserButton` (it holds Sign out) to the sidebar and to the phone top bar (`admin-nav.tsx`, new `admin-account.css`). It was pushed after #16 was merged, so it is only on the branch. It needs a new pull request into `main`.

## What was checked (15 December, in a sandbox checkout)
- `npx tsc --noEmit`: passes on `main` (`ade417e`) and on `104-admin-redesign` (with the sign out fix).
- `npm test` (script runs `lib/engine/*.test.ts`): 262 of 262 pass on `main`. This includes the lead-reply and lead-intent tests.
- NOT run: `next build` (the sandbox cannot reach Google Fonts; Vercel is the real build check). I did not check the Vercel build of `ade417e` or of the branch.
- NOT seen: the admin pages in a browser. No screenshot yet. Nothing is claimed about how it looks on the owner's phone.

## Open pull requests and branches
- #15 (`098-pro-dashboard`): old copy of work already on `main`, has merge conflicts, adds `lib/plan.ts` next to `lib/plans.ts` and ignores the database plan. Recommendation: close it. The owner has not said "close 15". Do not resolve the conflicts.
- Branch `104-admin-look` exists. Not made in this session; not reviewed. Ask the owner before deleting it.

## Owner to check (phone, https://leadnest2-lk9j.vercel.app in a private tab)
1. Open `/admin`: sidebar on a wide screen, tab bar on the phone, More sheet opens and closes.
2. Do the other admin pages (Leads, Users, Activity, Settings, Keys) look right with the new style? Only their colours and cards changed.
3. Sign out: it works only after the sign out branch is merged and deployed.
4. Lead detail page checks from Handoff 103 (copy, Reply on X, WhatsApp, three dots, Undo).

## Limits to know
- Apply `20261215020000_hidden_leads.sql` in Supabase or hiding leads fails (Handoff 101). Not checked whether it was applied.
- The "Unclear intent" badge is stale until the next full page load.

## Next (one chunk per turn)
1. Open a pull request for the sign out fix (branch `104-admin-redesign` into `main`) and merge it. Owner sends a phone screenshot of `/admin`; fix what it shows. Close #15 if the owner agrees.
2. Update `HANDOFF.md` to point to the newest handoff (it still says 97).
3. Email alerts, then WhatsApp and Telegram (the owner chooses the email provider and adds the key in Vercel himself, never in chat). Onboarding already offers Email, ticked, so build it or remove that option before launch.
4. Pro payment with Paystack. Owner decides first: price in naira, niche cap, monthly or yearly, trial or not. Then his Paystack account and `PAYSTACK_SECRET_KEY` in Vercel.
5. Update `docs/BUILD_PLAN.md`: it is out of date (still lists the dashboard as TODO).

## Before going live (owner)
- Roll the Clerk secret key that is in the public repo.
- Make the Clerk Production instance (needs his own domain, not `vercel.app`).
- Check `.env.production` (it is in the repo) holds no secret.
- Lawyer review of Privacy and Terms.
- Real contact email in `lib/site.ts` (empty in Handoff 95; not checked now).
- Full phone test (Handoff 95 section 8); forgot password and email verification were never tested end to end.
- Public copy says 28 days while the engine keeps 72 hours (Handoff 88, known gap 3): ask the owner before changing.
- Engine health from Handoff 88 (may be outdated): credit overspend (1451 of 650), `GROQ_API_KEY` on Vercel, heartbeat calling the site, Firecrawl keys carrying about 170 search credits a day.

## Undo
Admin redesign: in Vercel promote the deployment of commit `c29f822` (before #16). No database change.
