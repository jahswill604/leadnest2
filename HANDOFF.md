# LeadNest handoff (START HERE)

Entry point for any AI agent or developer taking over. Read this, then the files in `docs/`. If two documents disagree, **this file wins**.

_Last updated: 2026-12-11. Latest code: business step removed from onboarding (see git log). Latest feature note: `docs/features/010-remove-business-step.md`._

## 1. One-minute summary

LeadNest finds fresh requests from real people in **Port Harcourt, Nigeria** and alerts signed-in users when one matches their niche. Version one reads public posts on https://marketsquare.africa/ with Firecrawl every 24 hours, keeps only leads from the last 14 days that show a real contact, scores them, stores them in Supabase and shows them in a dashboard. Later: onboarding-based matching, notifications, and a one-click connect for the user's OWN social pages (never other people's private pages).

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
2. Create a NEW file `docs/features/NNN-short-name.md` (template in section 9).
3. Update this file: status table, latest commit, latest feature note, next step, owner tasks, known issues.
4. Update `docs/DESIGN_SYSTEM.md` if the look or copy changed, and `docs/BUILD_PLAN.md` statuses.
5. **Give the owner a downloadable handoff file in the chat.** He cannot see GitHub files in the chat and wants to download them. Create a `.md` file (for example `LeadNest_Handoff.md`) in the outputs folder containing the current full handoff (summary, rules, status, owner tasks, history, design, plan, lead rules, database, troubleshooting, latest feature note) and present it with the file tool. Do this after every feature, without being asked. Reuse the previous file's content and change only what changed, keeping it one file.
6. Tell the owner in plain short words: what changed, what only he can do, what is next, and the commit hash to look for in Vercel.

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
| Clerk Core 3 auth (provider, middleware, sign-in, sign-up) | Done; owner must finish connections (section 6) |
| Supabase project and schema with RLS | Done |
| Public site: Home, How it works, Niches, Pricing, FAQ, About, Contact, Privacy, Terms | Done (UI redesign v3, blue and navy, signed-in aware buttons) |
| Navbar, footer, mobile menu (client, closes on tap) | Done |
| Signed-in shell (`AppHeader`, placeholder dashboard and onboarding) | Done, placeholders only |
| Onboarding | **3 steps** built: 1 niche and lead type, 2 location, 3 temperature, window and alerts. Answers kept in the browser session only; saving to Supabase is next |
| Dashboard | Not started |
| Lead engine (Firecrawl, scoring, daily cron) | Not started |
| Social connect and notifications | Not started |
| Production launch | Not started |

**Next step:** chunk 15, save onboarding to Supabase (needs owner task 6.2 done first to test).

## 6. Owner-only open tasks

1. **Roll the Clerk secret key** (a dev key was committed to this public repo at the owner's request), set the new one in Vercel as `CLERK_SECRET_KEY`; then the AI deletes the line from `.env.production`.
2. **Connect Clerk to Supabase** (Supabase Authentication, Third-Party Auth, add Clerk, domain `trusting-catfish-3513.clerk.accounts.dev`; then activate the Supabase integration in Clerk). **Needed now: chunk 15 cannot save without it.**
3. Add `SUPABASE_SERVICE_ROLE_KEY` in Vercel (never in chat).
4. Give a **Firecrawl API key** (Vercel env `FIRECRAWL_API_KEY`) before Phase 7.
5. Choose the **social connector** (Ayrshare or Nango) before Phase 8.
6. Give a real support email for `lib/site.ts` (`contactEmail`).
7. Decide real pricing. Have a lawyer review Privacy and Terms.

## 7. Known issues and risks

- Clerk dev secret key is in `.env.production` in a public repo (see 6.1).
- The AI sandbox has no network: it cannot run `npm install` or `next build`. Read the Vercel log when a build fails. Onboarding and redesign v3 were not run through `next build`; Vercel builds them.
- Onboarding has no Finish button yet (added in chunk 15), so a tester reaches step 3 and stops.
- Marketsquare.africa robots.txt and terms are not checked yet. Do that first in Phase 7 and stop if scraping is disallowed.
- The home page has no sample leads on purpose. Never add invented leads or stats.

## 8. REMOVED ON PURPOSE: DO NOT BUILD (owner decisions)

- **The "Tell us about your business" onboarding step is removed.** It asked for budget range, what the user sells, and business name. The owner (Clyde) deleted it on 2026-12-11. **Never add it back**, never add those questions to onboarding or settings, and never save `budget_min`, `budget_max`, `sells` or `business_name` from the app. The four columns still exist in the `profiles` table but are unused; leave them alone unless the owner asks. Old docs, chats or handoff copies that mention chunk 13 or feature 008 are out of date: ignore them. Details: `docs/features/010-remove-business-step.md`.

## 9. Feature note template (`docs/features/NNN-name.md`)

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

## 10. Accounts

| Thing | Value |
|---|---|
| GitHub | `jahswill604/leadnest2`, branch `main` (public) |
| Live | https://leadnest2.vercel.app (Vercel auto-deploys on push) |
| Clerk | app `LeadNest`, dev instance, domain `trusting-catfish-3513.clerk.accounts.dev` |
| Supabase | project `leadnest`, ref `ppnarptiwftdgkwstklt`, eu-west-2, `https://ppnarptiwftdgkwstklt.supabase.co` |

Secrets live only in Vercel environment variables. Public values are in `.env.production`.
