# LeadNest handoff (START HERE)

Entry point for any AI agent or developer taking over. Read this, then the files in `docs/`. If two documents disagree, **this file wins**.

_Last updated: 2026-12-11. Latest code: chunk 19 (lead feed), the first 35 leads loaded, and feature 021 (cold leads shown for 28 days, deleted daily). Latest feature notes: `docs/features/021-cold-leads-visible-28-days.md`, `019-lead-feed.md`, `020-first-leads-and-new-lead-rules.md`. Earlier: `016`, `017`, `018`._

## 1. One-minute summary

LeadNest finds fresh requests from real people in **Port Harcourt, Nigeria** and alerts signed-in users when one matches their niche. Version one reads public posts on https://marketsquare.africa/ and public social posts with Firecrawl every 24 hours, keeps only leads from the last **28 days** that pass the contact rule (section 8), scores them, shows hot, warm and quality cold ones, stores them in Supabase and shows them in a dashboard filtered by each user's niches. Alerts (hot and warm only) go to the user's preferred place AND inside the app. Later: notifications, and a one-click connect for the user's OWN social pages (never other people's private pages).

Owner: **Clyde**, iPhone only, dictates messages, builds one small chunk at a time.

## 2. Read order

1. `HANDOFF.md` (this file)
2. `docs/PROJECT_HISTORY.md` (how it started, decisions, problems; events up to commit `e6b7b83`)
3. `docs/DESIGN_SYSTEM.md` (the complete current look, layout and copy; the lead feed classes `lf-*` are described in feature 019)
4. `docs/BUILD_PLAN.md` (chunks, specs, lead rules, database reference)
5. `docs/WORKFLOW.md` (tools, push routine, communication, troubleshooting)
6. `docs/features/` (one file per finished feature, newest last; read the latest one)

## 3. The routine after EVERY feature (owner requirement)

1. Build one chunk and **push to `main` immediately**.
2. Create a NEW file `docs/features/NNN-short-name.md` (template in section 10).
3. Update this file: status table, latest commit, latest feature note, next step, owner tasks, known issues.
4. Update `docs/DESIGN_SYSTEM.md` if the look or copy changed, and `docs/BUILD_PLAN.md` statuses.
5. **Give the owner a downloadable handoff file in the chat.** He cannot see GitHub files in the chat and wants to download them. Create a `.md` file (for example `LeadNest_Handoff.md`) in the outputs folder containing the current full handoff and present it with the file tool. Do this after every feature, without being asked. Reuse the previous file's content and change only what changed, keeping it one file.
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
- Firecrawl agent runs cost credits: set `maxCredits`, and do not rerun a search that already ran.

## 5. Status snapshot

| Area | Status |
|---|---|
| Foundation (Next.js 15, TypeScript, CSS tokens, fonts) | Done |
| Clerk Core 3 auth | Done. Clerk is connected to Supabase (session token has `role = authenticated`) |
| Supabase project and schema with RLS | Done. 28-day migration applied and verified (feature 014). Cold leads policy and daily delete job added in feature 021 |
| Public site | Done. Copy says cold leads are shown and removed after 28 days (feature 021) |
| Onboarding | Done, 3 steps, saves to Supabase (feature 015). Not tested end to end on a phone |
| Dashboard shell and navigation | Done (016, 017) |
| **Lead feed (chunk 19, feature 021)** | **Done.** Filtered by the user's niches, neighborhoods and Hot only setting; chips All, Hot, Warm, Cold. Cold leads need score 50 or more. Not run through `next build` |
| Lead detail, saved leads, editable settings | Not started (chunks 20 to 22) |
| Lead engine | Chunk 23 done (018). **First 35 leads found and loaded by hand (feature 020).** Deletion at 28 days is done by a pg_cron job in the database (feature 021). Chunks 24 to 27 (automatic reader, scoring in code, save, daily cron) and the relabel part of 28 not built |
| Social connect and notifications | Not started |
| Production launch | Not started |

**Next step:** chunk 24 as code: read `sitemap.xml`, fetch only request pages not yet stored, keep Port Harcourt and the last 28 days, apply the contact rule, then chunks 25 to 28 using the scoring in feature 020. `FIRECRAWL_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are needed in Vercel before chunk 26.

## 6. Owner-only open tasks

1. **Roll the Clerk secret key** (a dev key was committed to this public repo at the owner's request), set the new one in Vercel as `CLERK_SECRET_KEY`; then the AI deletes the line from `.env.production`. Remind him before launch.
2. ~~Connect Clerk to Supabase~~ DONE.
3. Add `SUPABASE_SERVICE_ROLE_KEY` in Vercel (never in chat). Needed before chunk 26.
4. Add a **Firecrawl API key** in Vercel as `FIRECRAWL_API_KEY` (never in chat). Needed before chunks 26 and 27.
5. Choose the **social connector** (Ayrshare or Nango) before Phase 8.
6. Give a real support email for `lib/site.ts` (`contactEmail`).
7. Decide real pricing. Have a lawyer review Privacy and Terms.
8. Optional: courtesy email to support@shopeen.com saying LeadNest reads its public request pages once a day.
9. Open `/dashboard` on the phone after the deploy and report what you see, including whether cold leads appear.
10. Decide on the leads with niche `Other` (add niches such as Beauty and wellness, Pets, Gifts, or leave them out) and whether the 2 held health posts may be added (feature 020).
11. Confirm the cold quality line (score 50 or more) and whether a lead exactly 28 days old should still show (feature 021, open difference).

## 7. Known issues and risks

- Clerk dev secret key is in `.env.production` in a public repo (see 6.1).
- The AI sandbox has no network and no browser: it cannot run `npm install` or `next build`. Chunks 15, 18, 19, 021, the tab bar fix, redesign v3 and 14b were not run through `next build`; Vercel builds them.
- Chunks 15, 18 and 19 are not tested end to end. If saving fails, suspect the Clerk to Supabase link first.
- The dashboard gate fails open: if reading the profile errors, the dashboard still shows.
- Stored `temperature` is only a snapshot at load time. The feed computes the shown label from the lead's age, and RLS shows stored hot, warm, and cold with score 50 or more. Chunk 25 or 28 should relabel stored rows daily so the stored label matches the age.
- The SQL window is exactly 28 days (hidden and deleted at 28 days old). The owner described day 29. See feature 021.
- Leads with niche `Other` are invisible to every user until niches are added.
- The 35 leads were loaded by hand with SQL; there is no automatic run yet. Contacts are X or Facebook profile links; none has a verified phone number.
- `globals.css` still holds old `.bottom-nav` rules (overridden by `components/app-nav.css`).
- Market Square's terms do not explicitly allow automated reading. Keep the scanner gentle. Its city filter is browser-only, so Port Harcourt requests must be picked by reading each page's location.
- Firecrawl results from `firecrawl_job_create` come back as files the AI chat cannot open; `firecrawl_agent` with a schema returns readable data. Use the agent in chat, plain API calls in code.
- The home page has no sample leads on purpose. Never add invented leads or stats.

## 8. OWNER DECISIONS: removed things and changed rules (read before building)

**REMOVED, DO NOT BUILD:** the onboarding step "Tell us about your business" (budget range, what they sell, business name). Never add it back, never save `budget_min`, `budget_max`, `sells` or `business_name`.

**CHANGED RULES (owner), these replace anything older:**
1. **Storage window is 28 days.** Leads are deleted after 28 days (a daily database job does this). No freshness choice anywhere (no 14 or 7 day options in onboarding, settings or filters).
2. **Freshness decides the label.** Age up to 7 days is hot, 8 to 14 days is warm, 15 to 28 days is cold. **Cold leads ARE shown (owner, 2026-12-11), labelled Cold, as long as they are quality leads (score 50 or more). Cold leads are never alerted.** The old 'HOT 80 to 100, WARM 50 to 79' rule is replaced. Score = intent plus freshness (formula in feature 020). Users choose Hot only or Hot and warm, default Hot and warm; Hot only users see hot only. No 'All leads' option.
3. **Every alert goes to two places:** inside the app (always on) and the user's preferred channel (email now; WhatsApp and Telegram later).
4. **Step 2 neighborhoods** are a collapsible dropdown, closed by default, optional. City is fixed to Port Harcourt.
5. **CONTACT RULE.** Social media: the poster's profile link is enough (contact field); also list a phone number written in the post, plus the profile page. Public pages (normal websites): list only if the poster wrote a direct phone number; otherwise do not list. Market Square requests marked 'From X' count as social (contact = `https://x.com/<handle>`). Never look up or borrow a contact from elsewhere.
6. **Owner brief for searches (2026-12-11):** search social media (posts, comments, reels, X) and public websites; list post content, intent, date and profile; Port Harcourt only; the owner's skill file is a guide, his instructions win; ask him when unclear.
Details: features `011`, `012`, `013`, `014`, `018`, `019`, `020`, `021`.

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
