# LeadNest handoff (START HERE)

Entry point for any AI agent or developer taking over. Read this, then the files in `docs/`. If two documents disagree, **this file wins**.

_Last updated: 2026-12-11. Latest code: chunk 18 and the tab bar fix. Chunk 23 (Market Square check) done, no code. Latest feature notes: `docs/features/016-dashboard-layout-nav.md`, `017-tab-bar-fix.md`, `018-market-square-check-and-contact-rule.md`._

## 1. One-minute summary

LeadNest finds fresh requests from real people in **Port Harcourt, Nigeria** and alerts signed-in users when one matches their niche. Version one reads public posts on https://marketsquare.africa/ with Firecrawl every 24 hours, keeps only leads from the last **28 days** that pass the contact rule (section 8), scores them, keeps only hot and warm ones, stores them in Supabase and shows them in a dashboard. Alerts go to the user's preferred place AND inside the app. Later: onboarding-based matching, notifications, and a one-click connect for the user's OWN social pages (never other people's private pages).

Owner: **Clyde**, iPhone only, dictates messages, builds one small chunk at a time.

## 2. Read order

1. `HANDOFF.md` (this file)
2. `docs/PROJECT_HISTORY.md` (how it started, decisions, problems; events up to commit `e6b7b83`)
3. `docs/DESIGN_SYSTEM.md` (the complete current look, layout and copy)
4. `docs/BUILD_PLAN.md` (chunks, specs, lead rules, database reference)
5. `docs/WORKFLOW.md` (tools, push routine, communication, troubleshooting)
6. `docs/features/` (one file per finished feature, newest last; read the latest one)

## 3. The routine after EVERY feature (owner requirement)

1. Build one chunk and **push to `main` immediately**.
2. Create a NEW file `docs/features/NNN-short-name.md` (template in section 10).
3. Update this file: status table, latest commit, latest feature note, next step, owner tasks, known issues.
4. Update `docs/DESIGN_SYSTEM.md` if the look or copy changed, and `docs/BUILD_PLAN.md` statuses.
5. **Give the owner a downloadable handoff file in the chat.** He cannot see GitHub files in the chat and wants to download them. Create a `.md` file (for example `LeadNest_Handoff.md`) in the outputs folder containing the current full handoff (summary, rules, status, owner tasks, history, design, plan, lead rules, database, troubleshooting, latest feature note) and present it with the file tool. Do this after every feature, without being asked. Reuse the previous file's content and change only what changed, keeping it one file.
6. Tell the owner in plain short words: what changed, what only he can do, what is next, and the commit hash to look for in Vercel.
7. **When the owner removes a feature, remove it from the build plan and docs too** so no later agent builds it. Keep at most one short "removed, never build" line.
8. **Database and account changes: the AI has Supabase, Clerk, GitHub and Firecrawl connectors.** Apply migrations yourself to project `leadnest` (ref `ppnarptiwftdgkwstklt`) only, then verify, and keep the SQL in `supabase/migrations/`. Clerk config can be changed with the Clerk connector, only on the app named `LeadNest` (`app_3NJ4sjrOXhXwSzQE5EZzTy763Ji`); the owner's other Clerk apps and Supabase projects are unrelated, never touch them. The Supabase connector cannot register third-party auth providers; that is dashboard only. The owner expects the AI to do connector tasks itself instead of asking him.

## 4. TOKEN AND CREDIT MANAGEMENT (owner requirement, follow strictly)

The owner pays for AI usage. Spend as little as possible without lowering quality.

- **Never resend files that did not change.** `push_files` replaces whole files, so send only changed or new files, several per call.
- **New knowledge goes in new small files** (`docs/features/NNN-*.md`) instead of rewriting big documents. Only rewrite a big doc when its content is now wrong.
- Read only what you need. Use `HANDOFF.md` and the latest feature note first; open other docs only when the task needs them.
- Do not re-read or re-fetch things already in context. Fetch documentation only to confirm a changed or new API.
- Batch work: one build per chunk, not many tiny pushes. Review code once before pushing.
- Keep replies short. No long recaps. Do not repeat file contents back to the owner.
- Prefer one targeted web search over many. Skip research for things you already know well.
- If a tool fails twice, stop and explain.
- Keep `HANDOFF.md` short (it is rewritten every feature).

## 5. Status snapshot

| Area | Status |
|---|---|
| Foundation (Next.js 15, TypeScript, CSS tokens, fonts) | Done |
| Clerk Core 3 auth (provider, middleware, sign-in, sign-up) | Done. Clerk is connected to Supabase (session token has `role = authenticated`; Clerk registered under Supabase Third-Party Auth) |
| Supabase project and schema with RLS | Done. 28-day migration applied and verified (feature 014) |
| Public site: Home, How it works, Niches, Pricing, FAQ, About, Contact, Privacy, Terms | Done. Copy says 28 days everywhere |
| Navbar, footer, mobile menu (client, closes on tap) | Done |
| Onboarding | Done, 3 steps, saves to Supabase (feature 015). Not yet tested end to end on a phone |
| Dashboard shell and navigation | Done (features 016, 017): `app/dashboard/layout.tsx` holds the header, tab bar and the onboarding gate for all `/dashboard/*`. Nav: Leads, Saved, Settings, Help (`lib/app-nav.ts`, max 5 items). Tab bar styles are in `components/app-nav.css`. Saved is a placeholder; Settings shows the saved answers read-only |
| Lead feed with filters, lead detail, saved leads, editable settings | Not started (chunks 19 to 22). Owner chose to build the lead engine first |
| Lead engine (Firecrawl, scoring, daily cron) | **Started.** Chunk 23 done (feature 018): robots.txt allows public pages, terms checked, test scrape worked. Chunks 24 to 28 not started |
| Social connect and notifications | Not started |
| Production launch | Not started |

**Next step:** chunk 24 (parse and filter). Read `sitemap.xml`, fetch only request pages not yet stored, keep Port Harcourt and the last 28 days, apply the contact rule. Details in `docs/features/018-market-square-check-and-contact-rule.md`. Chunks 24 and 25 need no Vercel keys; `FIRECRAWL_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are needed before chunks 26 and 27.

## 6. Owner-only open tasks

1. **Roll the Clerk secret key** (a dev key was committed to this public repo at the owner's request), set the new one in Vercel as `CLERK_SECRET_KEY`; then the AI deletes the line from `.env.production`. The owner chose on 2026-12-11 to leave it for now; remind him before launch and before any real users.
2. ~~Connect Clerk to Supabase~~ DONE 2026-12-11.
3. Add `SUPABASE_SERVICE_ROLE_KEY` in Vercel (never in chat). Needed before chunk 26.
4. Add a **Firecrawl API key** in Vercel as `FIRECRAWL_API_KEY` (never in chat). Needed before chunk 26 and 27.
5. Choose the **social connector** (Ayrshare or Nango) before Phase 8.
6. Give a real support email for `lib/site.ts` (`contactEmail`).
7. Decide real pricing. Have a lawyer review Privacy and Terms.
8. Optional: send a courtesy email to support@shopeen.com (Market Square's owner) saying LeadNest reads its public request pages once a day.

## 7. Known issues and risks

- Clerk dev secret key is in `.env.production` in a public repo (see 6.1).
- The AI sandbox has no network and no browser: it cannot run `npm install`, `next build` or look at the site. Read the Vercel log when a build fails and ask the owner for a screenshot when something looks wrong. Chunks 15, 18, the tab bar fix, redesign v3 and 14b were not run through `next build`; Vercel builds them.
- Chunks 15 and 18 have not been tested end to end. If saving fails, suspect the Clerk to Supabase link first (see `docs/WORKFLOW.md` troubleshooting) and ask for the exact error.
- The dashboard gate fails open: if reading the profile errors, the dashboard still shows.
- `globals.css` still holds old `.bottom-nav` rules (inside the 700px block). They are overridden by `components/app-nav.css` and can be deleted in a later cleanup.
- `docs/BUILD_PLAN.md` still has the OLD contact wording in lead rule 3 ("phone, WhatsApp or email"). Section 8 of this file wins. Fix it when that file is next touched.
- Market Square's terms do not explicitly allow automated reading. Keep the scanner gentle (once a day, only new pages, a pause between requests, no evasion). Its city filter is browser-only, so Port Harcourt requests must be picked by reading each page's location.
- The home page has no sample leads on purpose. Never add invented leads or stats.

## 8. OWNER DECISIONS: removed things and changed rules (read before building)

**REMOVED, DO NOT BUILD:** the onboarding step "Tell us about your business" (budget range, what they sell, business name). Never add it back, never add those questions to onboarding or settings, never save `budget_min`, `budget_max`, `sells` or `business_name` (columns exist but are unused; do not drop them without the owner).

**CHANGED RULES (owner), these replace anything older:**
1. **Freshness is fixed at 28 days.** Leads older than 28 days are hidden or removed. There is NO freshness choice anywhere: the 14 and 7 day options were removed from onboarding (feature 012) and must not be added to onboarding, settings or filters.
2. **Cold leads (score below 50) are never shown or alerted.** Users choose Hot only (80 to 100) or Hot and warm (50 to 100), default Hot and warm. There is no "All leads" option.
3. **Every alert goes to two places:** inside the app (dashboard notification, always on, cannot be turned off) and the user's preferred channel (email now; WhatsApp and Telegram later).
4. **Step 2 neighborhoods** are a collapsible dropdown, closed by default, optional. City is fixed to Port Harcourt.
5. **CONTACT RULE (2026-12-11).** If a lead comes from social media, the poster's profile link is enough contact; put it in the lead's contact field. If it comes from public pages (normal websites), a WhatsApp contact written by the poster is required before the lead is listed; otherwise reject. Market Square requests marked "From X" count as social media (contact = `https://x.com/<handle>`); a request posted directly on Market Square with no social origin counts as a public page and needs WhatsApp. Never look up or borrow a contact from elsewhere.
Details: `docs/features/011-alert-places-and-28-days.md`, `012-freshness-fixed-28-days.md`, `013-28-days-copy-and-migration.md`, `014-migration-28-days-applied.md`, `018-market-square-check-and-contact-rule.md`.

## 9. (reserved)

## 10. Feature note template (`docs/features/NNN-name.md`)

```
# NNN Feature name
Date, commit hash
What was made: ...
Files added or changed: ...
What the user sees: ...
Decisions and why: ...
Owner must do: ...
Next: ...
```

## 11. Accounts

| Thing | Value |
|---|---|
| GitHub | `jahswill604/leadnest2`, branch `main` (public) |
| Live | https://leadnest2.vercel.app (Vercel auto-deploys on push) |
| Clerk | app `LeadNest` (`app_3NJ4sjrOXhXwSzQE5EZzTy763Ji`), dev instance, domain `trusting-catfish-3513.clerk.accounts.dev` |
| Supabase | project `leadnest`, ref `ppnarptiwftdgkwstklt`, eu-west-2, `https://ppnarptiwftdgkwstklt.supabase.co` (other projects on the account are unrelated) |

Secrets live only in Vercel environment variables. Public values are in `.env.production`.
