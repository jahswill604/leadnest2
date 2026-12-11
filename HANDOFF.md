# LeadNest handoff

Read this first. It lets a new AI (or developer) continue the project exactly as the previous one did.
Update this file after EVERY finished feature, then push it with the feature (same commit or the next one).

_Last updated: 2026-12-11, after the Clerk Core 3 upgrade (Phase 2 public site already pushed)._

## 1. What the product is

LeadNest is a website that finds fresh leads in **Port Harcourt, Nigeria** and alerts users when a lead matches their niche.

- Source for now: https://marketsquare.africa/ (public posts only), scraped with **Firecrawl**.
- Covers **all niches**, **Port Harcourt only**, only leads posted in the **last 14 days**.
- The scrape and search run automatically **every 24 hours**.
- After sign-up a user does onboarding (niche, location, other details), then gets notified when a lead matches.
- Planned later: a one-click button to connect the user's own social pages (third-party connector: Ayrshare or Nango, not chosen yet). This reads only the user's OWN pages. Reading other people's private pages or groups is not possible and must not be built.

## 2. How the owner works (follow this)

- The owner (Clyde) is **phone-only (iPhone)** and often dictates messages, so wording can be rough. Keep replies short, plain and easy to follow on a phone.
- **Push every finished chunk to GitHub immediately** (repo below, branch `main`). Do not wait to be asked.
- **After every feature, update this HANDOFF.md** and push it.
- Build one small chunk at a time, finish it, then move to the next.
- Always prefer best practice and say why in one line.
- Tell the owner clearly which steps only they can do (keys, dashboards).
- Never ask the owner to paste secret keys in chat. Secrets go into Vercel environment variables.

## 3. Accounts and where things live

| Thing | Value |
|---|---|
| GitHub repo | `jahswill604/leadnest2`, branch `main` |
| Live site | https://leadnest2.vercel.app (Vercel, auto-deploys on push) |
| Clerk app | `LeadNest` (development instance), domain `trusting-catfish-3513.clerk.accounts.dev` |
| Supabase project | `leadnest`, ref `ppnarptiwftdgkwstklt`, region eu-west-2, URL `https://ppnarptiwftdgkwstklt.supabase.co` |

Tools the previous AI used: a GitHub connector (`push_files` works for commits; it cannot create repos), a Clerk connector, a Supabase connector (can create projects and run migrations), and a Firecrawl connector.

## 4. Tech stack

- Next.js 15 (App Router, TypeScript), React 19. Needs Node >= 20.9.
- Clerk **Core 3**: `@clerk/nextjs` v7. Use `<Show when="signed-in">` and `<Show when="signed-out">`. The old `SignedIn`, `SignedOut` and `Protect` components no longer exist.
- Supabase (Postgres) with row level security. Clerk session tokens are used as the Supabase auth token (Clerk third-party auth).
- Plain CSS in `app/globals.css` with design tokens (light and dark mode). No Tailwind.

## 5. Folder map

- `app/` pages: `page.tsx` (home), `about`, `privacy`, `terms`, `sign-in/[[...sign-in]]`, `sign-up/[[...sign-up]]`, `dashboard` (placeholder), `onboarding` (placeholder).
- `components/` `Navbar.tsx`, `Footer.tsx`, `SiteShell.tsx` (wraps public pages).
- `lib/site.ts` site name, city, `contactEmail` (empty until the owner gives one).
- `lib/supabase/server.ts` (server client with the user's Clerk token), `client.ts` (`useSupabase` hook), `admin.ts` (service-role client, server only, for the daily job).
- `middleware.ts` Clerk middleware. `/dashboard` and `/onboarding` require sign-in.
- `supabase/migrations/` the database schema (already applied to the project).
- `.env.example` and `.env.production` environment variables (see section 8).

## 6. Database (Supabase)

Tables: `profiles` (one row per Clerk user id, text), `alert_preferences`, `leads`, `saved_leads`, `scrape_runs`. Row level security is on for all five.

- Users see and edit only their own rows (the Clerk user id is the JWT `sub` claim).
- `leads`: signed-in users can only read rows with `posted_at` in the last 14 days. Only the server (service role) can write.
- `scrape_runs`: no policies on purpose, server only.

## 7. Lead rules (from the owner's generate-leads skill)

The skill file is `Master_lead_improved__generate-leads_.skill` (a zip). Ask the owner to upload it again if you need the full text. Key rules to implement in the daily job:

1. Public pages only. No logins, no private groups, no bypassing blocks.
2. Never invent or guess a field. Missing means `Not found`.
3. A lead on a normal website must show a **direct contact written in the post** (phone, WhatsApp or email). No contact means reject. Never look up or borrow contacts from elsewhere.
4. Date must be verifiable and inside the window (14 days here). Unverifiable date means not HOT.
5. Real individuals only. Reject agent adverts, developer or brand posts, listings, bots, news, "my client needs..." posts from agents.
6. No duplicates: dedupe by URL, phone number and near-identical text (the `leads` table has unique `source_url` and `fingerprint`).
7. Score 0 to 100: clear action +30, urgency +20, budget +15, specific area and type +15, contact or asks for DM +10, posted within 7 days +10. **HOT 80 to 100, WARM 50 to 79, COLD below 50.**
8. Be honest about counts in `scrape_runs` (checked, saved, rejected, duplicates).

## 8. Environment variables

Public values are committed in `.env.production`. Secrets belong in **Vercel Settings, Environment Variables** only.

- Public: `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, Clerk sign-in and sign-up URLs and redirects, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (a Supabase publishable key).
- Secrets (Vercel only): `CLERK_SECRET_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `FIRECRAWL_API_KEY`, `CRON_SECRET`.

**Known security issue:** the owner asked for a development `CLERK_SECRET_KEY` to be committed to `.env.production` so the site would run. The repo is public, so that key is exposed. To fix: the owner rolls the key in the Clerk dashboard, sets the new one in Vercel, then this line is deleted from `.env.production` and pushed.

## 9. Build plan and status

### Done
- Phase 1 Foundation: shared styles, layout metadata, env template, Clerk provider and middleware, Supabase clients.
- Phase 2 Public website: navbar (mobile menu), footer, home sections (hero, how it works, niches, why, pricing, FAQ, contact), About, Privacy, Terms. Pricing is placeholder (Starter free beta, Pro coming soon). Privacy and Terms are drafts that need a lawyer's review.
- Phase 3 Auth (partly): Clerk sign-in and sign-up pages, redirects (new users to `/onboarding`, returning to `/dashboard`).
- Phase 5 Database: all tables, indexes, triggers and RLS applied.
- Clerk Core 3 upgrade (this commit): `@clerk/nextjs` v7, `Show` replaces `SignedIn` and `SignedOut`, Next ^15.5, Node >= 20.9. This was needed because Clerk blocked sign-up for apps on the old SDK.

### Not done yet (in order)
1. Phase 3 leftovers: password reset and email verification check, phone test of the whole sign-up flow.
2. Phase 4 Onboarding: step 1 niche and lead type; step 2 location and neighborhoods; step 3 budget, what they sell, business name; step 4 temperature, 14-day window, alert channels; save to `profiles` and `alert_preferences`; mark `onboarding_completed`.
3. Phase 6 Dashboard: layout and nav, lead feed with filters (niche, freshness, score), lead detail with Save and Contact, saved leads page, settings page.
4. Phase 7 Lead engine: check marketsquare.africa robots.txt and terms, test one Firecrawl scrape, parse posts and apply the rules in section 7, scoring, dedupe, write to Supabase with the admin client, log in `scrape_runs`, Vercel Cron every 24 hours (protect the route with `CRON_SECRET`), delete or hide leads older than 14 days.
5. Phase 8 Social connect and alerts: choose connector (Ayrshare or Nango), Connect button for the user's own pages, matching of new leads to each profile, alerts (email first, then WhatsApp or Telegram).
6. Phase 9 Finish: full phone test, deploy to production on the owner's own domain with a Clerk production instance.

### Owner-only tasks still open
- Roll the Clerk secret key and set it in Vercel (see section 8).
- Add `SUPABASE_SERVICE_ROLE_KEY` in Vercel.
- Connect Clerk to Supabase: Supabase Authentication, Third-Party Auth, add Clerk with the Clerk domain; then activate the Supabase integration in the Clerk dashboard. Until then, signed-in users cannot read their own rows.
- Give a Firecrawl API key (Vercel env) before Phase 7.
- Choose the social connector before Phase 8.
- Give a real support email for `lib/site.ts`.

## 10. Next step

Start **Phase 4: Onboarding** (after the owner confirms sign-up works on the live site). Build step 1 first, push, update this file, then continue.

## 11. Working loop for each feature

1. Build the smallest useful chunk.
2. Push it to `main` immediately with a clear commit message.
3. Update section 9 and section 10 of this file, push.
4. Tell the owner in plain words what changed, what they must do, and what comes next.
