# LeadNest handoff (START HERE)

This is the entry point for any AI agent or developer taking over the project. Read this file first, then the four documents in `docs/`. After reading them you should understand the project as well as the AI that built it so far.

_Last updated: 2026-12-11. Updated after: detailed handoff documentation (docs folder added). Latest code commit before this one: `e6b7b83` (hamburger menu and single sign-out)._

## 1. One-minute summary

LeadNest is a website that finds fresh buyer and renter style leads in **Port Harcourt, Nigeria** and alerts signed-in users when a lead matches their niche. Version one reads public posts on https://marketsquare.africa/ using Firecrawl, once every 24 hours, keeps only leads from the last 14 days, scores them, stores them in Supabase and shows them in a dashboard. Later versions add onboarding-based matching, notifications and a one-click connect for the user's OWN social pages.

The owner is **Clyde**, who works **only from an iPhone** and often dictates messages. He builds step by step and wants every finished chunk pushed to GitHub straight away, with this handoff updated every time.

## 2. Read order

1. `HANDOFF.md` (this file): status, what was just made, what is next.
2. `docs/PROJECT_HISTORY.md`: how the project started, the idea, every decision and every problem so far.
3. `docs/DESIGN_SYSTEM.md`: the complete design, layout and look, with exact values.
4. `docs/BUILD_PLAN.md`: all 34 planned chunks with status and detailed specs for what is still to build.
5. `docs/WORKFLOW.md`: exactly how the previous AI worked (tools, push steps, handoff routine, communication style, troubleshooting).

## 3. Status snapshot

| Area | Status |
|---|---|
| Project foundation (Next.js 15, TypeScript, global styles) | Done |
| Clerk auth (Core 3, provider, middleware, sign-in and sign-up pages) | Done, needs owner to finish Clerk and Supabase connections (section 6) |
| Supabase project and database schema with row level security | Done |
| Public website (home, About, Privacy, Terms, navbar, footer) | Done |
| Signed-in shell (`AppHeader`, placeholder dashboard and onboarding) | Done, placeholders only |
| Onboarding (4 steps, saves to Supabase) | Not started (next) |
| Dashboard (lead feed, detail, saved leads, settings) | Not started |
| Lead engine (Firecrawl scrape of Market Square Africa, scoring, daily cron) | Not started |
| Social page connect and notifications | Not started |
| Production launch (own domain, Clerk production instance) | Not started |

## 4. What was just made (latest feature)

**Detailed handoff documentation.** Added `docs/PROJECT_HISTORY.md`, `docs/DESIGN_SYSTEM.md`, `docs/BUILD_PLAN.md` and `docs/WORKFLOW.md`, and rewrote this file. No application code changed in this commit.

Immediately before that (code):
- `e6b7b83`: mobile menu is a hamburger icon (was a text button); only one sign-out (profile button menu) because the extra Sign out button was redundant.
- `f0ed9c0`: added `components/AppHeader.tsx` for signed-in pages.
- `a386858`: upgraded to Clerk Core 3 (`@clerk/nextjs` ^7) because Clerk blocked sign-up for apps on the old SDK; replaced `SignedIn` and `SignedOut` with `Show`; Next ^15.5; Node >= 20.9.

## 5. Next step

Build **Phase 4, chunk 11: onboarding step 1 (niche and lead type)**. Full spec in `docs/BUILD_PLAN.md`. First confirm with the owner that sign-up works on the live site. Build one chunk, push, update this file and `docs/BUILD_PLAN.md`, tell the owner.

## 6. Owner-only open tasks (the AI cannot do these)

1. **Roll the Clerk secret key** (it was committed to this public repo at the owner's request, see section 7), put the new key in Vercel as `CLERK_SECRET_KEY`, then the AI deletes the line from `.env.production`.
2. **Connect Clerk to Supabase**: Supabase Authentication, Third-Party Auth, add Clerk with domain `trusting-catfish-3513.clerk.accounts.dev`; then activate the Supabase integration in the Clerk dashboard. Without it, signed-in users cannot read their own rows.
3. Add `SUPABASE_SERVICE_ROLE_KEY` in Vercel (Supabase Project Settings, API Keys). Never paste it in chat.
4. Provide a **Firecrawl API key** (Vercel env var `FIRECRAWL_API_KEY`) before Phase 7.
5. Choose the **social connector** (Ayrshare or Nango) before Phase 8.
6. Provide a real support email for `lib/site.ts` (`contactEmail`).
7. Decide real pricing (current pricing is a placeholder).
8. Have a lawyer review the draft Privacy and Terms pages before public launch.

## 7. Known issues and risks

- **Secret key in a public repo.** `.env.production` currently contains a development `CLERK_SECRET_KEY`. The owner explicitly asked for this so the deployment would run. It remains in git history. Fix = roll the key (section 6 item 1), then remove it.
- **Pricing, contact email, Privacy and Terms are placeholders or drafts.**
- **Mobile menu stays open after tapping a link** (it is a plain `<details>` element). Fix needs a small client component. Low priority.
- The AI could not run `next build` locally (no network in its sandbox). Builds happen on Vercel; read the Vercel log when something fails.
- Marketsquare.africa has not been checked yet for robots.txt or terms. Do this first in Phase 7 and stop if scraping is disallowed.

## 8. Accounts and configuration

| Thing | Value |
|---|---|
| GitHub repo | `jahswill604/leadnest2`, branch `main` (public) |
| Live site | https://leadnest2.vercel.app (Vercel, auto-deploy on push to `main`) |
| Clerk | app `LeadNest`, development instance, domain `trusting-catfish-3513.clerk.accounts.dev` |
| Supabase | project `leadnest`, ref `ppnarptiwftdgkwstklt`, region `eu-west-2`, URL `https://ppnarptiwftdgkwstklt.supabase.co` |

Public environment values are committed in `.env.production`. Secrets belong only in Vercel environment variables. Full list is in `docs/WORKFLOW.md`.

## 9. Golden rules (details in docs/WORKFLOW.md)

1. Push every finished chunk to `main` immediately.
2. After every feature, update this file, `docs/BUILD_PLAN.md` and any doc that changed, and push.
3. One small chunk at a time. Short, plain, phone-friendly replies.
4. Prefer best practice and say why in one line.
5. Tell the owner exactly which steps only he can do.
6. Never ask for or print secret keys in chat. Never fake results.
