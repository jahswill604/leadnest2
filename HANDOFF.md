# LeadNest handoff (START HERE)

Entry point for any AI agent or developer taking over. Read this, then the files in `docs/`. If two documents disagree, **this file wins**.

_Last updated: 2026-12-11. Latest code commit: `4a69666` (UI redesign). Latest feature note: `docs/features/001-ui-redesign.md`._

## 1. One-minute summary

LeadNest finds fresh requests from real people in **Port Harcourt, Nigeria** and alerts signed-in users when one matches their niche. Version one reads public posts on https://marketsquare.africa/ with Firecrawl every 24 hours, keeps only leads from the last 14 days that show a real contact, scores them, stores them in Supabase and shows them in a dashboard. Later: onboarding-based matching, notifications, and a one-click connect for the user's OWN social pages (never other people's private pages).

Owner: **Clyde**, iPhone only, dictates messages, builds one small chunk at a time.

## 2. Read order

1. `HANDOFF.md` (this file)
2. `docs/PROJECT_HISTORY.md` (how it started, decisions, problems; events up to commit `e6b7b83`)
3. `docs/DESIGN_SYSTEM.md` (the complete current look, layout and copy)
4. `docs/BUILD_PLAN.md` (34 chunks, specs, lead rules, database reference)
5. `docs/WORKFLOW.md` (tools, push routine, communication, troubleshooting)
6. `docs/features/` (one file per finished feature, newest last; read the latest one)

## 3. The routine after EVERY feature (owner requirement)

1. Build one chunk and **push to `main` immediately**.
2. Create a NEW file `docs/features/NNN-short-name.md` (use the template in section 8) describing what was made, files, behaviour, owner tasks, next step.
3. Update this file: status table, 'Latest code commit', 'Latest feature note', next step, owner tasks, known issues.
4. Update `docs/DESIGN_SYSTEM.md` if the look or copy changed, and `docs/BUILD_PLAN.md` statuses.
5. Tell the owner in plain short words: what changed, what only he can do, what is next, and the commit hash to look for in Vercel.

## 4. TOKEN AND CREDIT MANAGEMENT (owner requirement, follow strictly)

The owner pays for AI usage. Spend as little as possible without lowering quality.

- **Never resend files that did not change.** `push_files` replaces whole files, so send only changed or new files, several per call.
- **New knowledge goes in new small files** (`docs/features/NNN-*.md`) instead of rewriting big documents. Only rewrite a big doc when its content is now wrong.
- Read only what you need. Use `HANDOFF.md` and the latest feature note first; open other docs only when the task needs them.
- Do not re-read or re-fetch things already in context. Do not fetch large documentation pages when you already know the API; fetch only to confirm a changed or new API.
- Batch work: one build per chunk, not many tiny pushes. Avoid pushing then re-pushing for small mistakes; review the code once before pushing.
- Keep replies short. No long recaps. Do not repeat file contents back to the owner.
- Prefer one targeted web search over many. Skip research for things you already know well.
- Do not run long loops or speculative tool calls. If a tool fails twice, stop and explain.
- Keep `HANDOFF.md` short (it is rewritten every feature, so every extra line costs tokens every time).

## 5. Status snapshot

| Area | Status |
|---|---|
| Foundation (Next.js 15, TypeScript, CSS tokens, fonts) | Done |
| Clerk Core 3 auth (provider, middleware, sign-in, sign-up) | Done; owner must finish connections (section 6) |
| Supabase project and schema with RLS | Done |
| Public site: Home, How it works, Niches, Pricing, FAQ, About, Contact, Privacy, Terms | Done (UI redesign `4a69666`) |
| Navbar and footer, mobile menu (client component, closes on tap) | Done |
| Signed-in shell (`AppHeader`, placeholder dashboard and onboarding) | Done, placeholders only |
| Onboarding | Not started (next) |
| Dashboard | Not started |
| Lead engine (Firecrawl, scoring, daily cron) | Not started |
| Social connect and notifications | Not started |
| Production launch | Not started |

## 6. Owner-only open tasks

1. **Roll the Clerk secret key** (a dev key was committed to this public repo at the owner's request), set the new one in Vercel as `CLERK_SECRET_KEY`; then the AI deletes the line from `.env.production`.
2. **Connect Clerk to Supabase** (Supabase Authentication, Third-Party Auth, add Clerk, domain `trusting-catfish-3513.clerk.accounts.dev`; then activate the Supabase integration in Clerk). Needed before any signed-in data access works.
3. Add `SUPABASE_SERVICE_ROLE_KEY` in Vercel (never in chat).
4. Give a **Firecrawl API key** (Vercel env `FIRECRAWL_API_KEY`) before Phase 7.
5. Choose the **social connector** (Ayrshare or Nango) before Phase 8.
6. Give a real support email for `lib/site.ts` (`contactEmail`).
7. Decide real pricing. Have a lawyer review Privacy and Terms.

## 7. Known issues and risks

- Clerk dev secret key is in `.env.production` in a public repo (see 6.1).
- The AI sandbox has no network: it cannot run `npm install` or `next build`. Read the Vercel log when a build fails. The redesign (`4a69666`) was not build-tested; fonts load through `next/font/google` at build time.
- Marketsquare.africa robots.txt and terms are not checked yet. Do that first in Phase 7 and stop if scraping is disallowed.
- Sample leads on the home page are clearly labelled as illustration. Never present them as real.

## 8. Feature note template (`docs/features/NNN-name.md`)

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

## 9. Accounts

| Thing | Value |
|---|---|
| GitHub | `jahswill604/leadnest2`, branch `main` (public) |
| Live | https://leadnest2.vercel.app (Vercel auto-deploys on push) |
| Clerk | app `LeadNest`, dev instance, domain `trusting-catfish-3513.clerk.accounts.dev` |
| Supabase | project `leadnest`, ref `ppnarptiwftdgkwstklt`, eu-west-2, `https://ppnarptiwftdgkwstklt.supabase.co` |

Secrets live only in Vercel environment variables. Public values are in `.env.production`.
