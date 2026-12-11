# LeadNest handoff (START HERE)

Entry point for any AI agent or developer taking over. Read this, then the files in `docs/`. If two documents disagree, **this file wins**.

_Last updated: 2026-12-11. Latest code: chunk 19 (lead feed), feature 021 (cold leads), feature 022 (onboarding Finish saves on the server), chunks 24 and 25 (lead engine library, not wired), 025 (engine repair) and 026 (parser fixed against real Market Square pages). Latest feature notes: `026-parser-real-page-check.md`, `025-lead-engine-repair.md`, `024-handoff-reconciliation.md`, `022-lead-engine-parse-score.md` (023 is out of date), `021-cold-leads-visible-28-days.md`._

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
2. Create a NEW file `docs/features/NNN-short-name.md` (template in section 10). The next free number is **027**.
3. Update this file: status table, latest commit, latest feature note, next step, owner tasks, known issues.
4. Update `docs/DESIGN_SYSTEM.md` if the look or copy changed, and `docs/BUILD_PLAN.md` statuses.
5. **Give the owner a downloadable handoff file in the chat.** He cannot see GitHub files in the chat. Create a `.md` file in the outputs folder containing the current full handoff and present it with the file tool. Do this after every feature, without being asked. Reuse the previous file's content and change only what changed, keeping it one file.
6. Tell the owner in plain short words: what changed, what only he can do, what is next, and the commit hash to look for in Vercel.
7. **When the owner removes a feature, remove it from the build plan and docs too** so no later agent builds it. Keep at most one short "removed, never build" line.
8. **Database and account changes: the AI has Supabase, Clerk, GitHub and Firecrawl connectors.** Apply migrations yourself to project `leadnest` (ref `ppnarptiwftdgkwstklt`) only, then verify, and keep the SQL in `supabase/migrations/`. Clerk config can be changed with the Clerk connector, only on the app named `LeadNest` (`app_3NJ4sjrOXhXwSzQE5EZzTy763Ji`); the owner's other Clerk apps and Supabase projects are unrelated, never touch them. The Supabase connector cannot register third-party auth providers; that is dashboard only. The owner expects the AI to do connector tasks itself instead of asking him.
9. **Before starting a chunk, check the repo for work that is not in this file** (git log and `lib/`, `app/`). Two agents once built the same chunk (see section 7).

## 4. TOKEN AND CREDIT MANAGEMENT (owner requirement, follow strictly)

The owner pays for AI usage. Spend as little as possible without lowering quality.

- **Never resend files that did not change.** `push_files` replaces whole files, so send only changed or new files, several per call.
- **New knowledge goes in new small files** (`docs/features/NNN-*.md`) instead of rewriting big documents.
- Read only what you need. Use `HANDOFF.md` and the latest feature note first; open other docs only when the task needs them.
- Do not re-read or re-fetch things already in context.
- Batch work: one build per chunk. Review code once before pushing.
- Keep replies short. No long recaps.
- Prefer one targeted web search over many. A plain web search for Market Square pages returns job sites, not requests; use `firecrawl_scrape` on a known page instead.
- If a tool fails twice, stop and explain.
- Firecrawl agent runs cost credits: set `maxCredits`, and do not rerun a search that already ran. A plain scrape costs 1 credit.
- The lead engine uses plain code, not AI, for parsing, filtering, scoring and dedupe.

## 5. Status snapshot

| Area | Status |
|---|---|
| Foundation (Next.js 15, TypeScript, CSS tokens, fonts) | Done |
| Clerk Core 3 auth | Done. Clerk is connected to Supabase (session token has `role = authenticated`) |
| Supabase project and schema with RLS | Done. 28-day migration applied (feature 014). Cold leads policy and daily delete job (feature 021) |
| Public site | Done. Copy says cold leads are shown and removed after 28 days |
| Onboarding | Done, 3 steps. Finish saves through a server action (feature 022, `70e08cf`). Not tested on a phone |
| Dashboard shell and navigation | Done (016, 017) |
| Lead feed (chunk 19, feature 021) | Done. Chips All, Hot, Warm, Cold. Cold needs score 50 or more |
| Lead detail, saved leads, editable settings | Not started (chunks 20 to 22) |
| Lead engine | Chunk 23 done. 35 leads loaded by hand (feature 020). Daily delete by pg_cron. **Chunks 24 and 25 built as library code in `lib/engine/` (sitemap, parse, score, niche, fingerprint, `buildLead`), repaired in 025, parser fixed against real pages in 026. About 20 tests. Nothing calls it.** Chunks 26 to 28 not built: no `app/api`, no `vercel.json`, no cron |
| Social connect and notifications | Not started |
| Production launch | Not started |

**Next step:** chunk 26. Server route that reads the sitemap, skips URLs whose slug names another city (saves credits, see note 026), scrapes new pages with Firecrawl (cap 60, small `maxAge`), runs `parseRequestPage` and `buildLead`, inserts with the service role (`lib/supabase/admin.ts`) and logs `scrape_runs`. Then 27 (`vercel.json` daily cron with `CRON_SECRET`) and 28 (relabel stored rows by age).

## 6. Owner-only open tasks

1. **Roll the exposed keys.** The Clerk dev secret key sits in `.env.production` in the public repo. Note 023 also says the Clerk, Supabase service role and Firecrawl keys were exposed. Roll them, set new values in Vercel, redeploy; then the AI deletes the line from `.env.production`.
2. Vercel variables `SUPABASE_SERVICE_ROLE_KEY`, `FIRECRAWL_API_KEY`, `CRON_SECRET`: note 023 says added on 2026-12-11 (not verified). Never paste secrets in chat.
3. Check the latest Vercel deployment (the commit of note 026); if red, send the error line.
4. On the phone: sign in, finish onboarding, tap Finish (feature 022). If it fails send the Vercel log line `saveOnboarding failed`. Then open `/dashboard` and report what you see, including cold leads.
5. Choose the **social connector** (Ayrshare or Nango) before Phase 8.
6. Give a real support email for `lib/site.ts` (`contactEmail`).
7. Decide real pricing. Have a lawyer review Privacy and Terms.
8. Optional: courtesy email to support@shopeen.com saying LeadNest reads its public request pages once a day.
9. Decide on leads with niche `Other` (add niches such as Beauty and wellness, Pets, Gifts, or leave them out) and whether the 2 held health posts may be added (feature 020).
10. Confirm the cold quality line (built at 50, rule said 30) and whether a lead exactly 28 days old should still show (feature 021).

## 7. Known issues and risks

- Still unverified on real pages: the BUDGET format, the exact way a Port Harcourt page writes its city, and whether the sitemap has `lastmod`. Verified in 026: URL pattern `/requests/x-<id>/<slug>`, `Category · City` line, `LOCATION **x**`, `POSTED **ISO**`, the X link, and `HR & recruitment` for job posts.
- Market Square is nationwide. The 12 newest requests on the home page included none from Port Harcourt, so most scraped pages will be rejected. Pre-filter by slug to save credits.
- Firecrawl may return cached copies; set a small `maxAge` in code.
- Chunks 24 and 25 were built by two agents and the second overwrote the first. Fixed in 025. Note `023-lead-engine-library.md` is out of date; follow 022 (engine) and 025, 026.
- Clerk dev secret key is in `.env.production` in a public repo (6.1).
- The AI sandbox has no network or browser: it cannot run `npm install`, `tsc` or `next build`. Chunks 15, 18, 19, 24, 25, features 021, 022, 025 and 026, the tab bar fix and redesign v3 were not run through `next build`; Vercel builds them.
- If saving fails, suspect the Clerk to Supabase link first. The dashboard gate fails open.
- Stored `temperature` is a snapshot at load time. The feed label follows the lead's age. Chunk 28 should relabel stored rows daily.
- The SQL window is exactly 28 days (hidden and deleted at 28 days old). The owner described day 29.
- **Feed will go empty:** pg_cron deletes old leads daily and nothing adds new ones until chunks 26 and 27 ship.
- Leads with niche `Other` are invisible to every user until niches are added.
- Contacts on the 35 hand-loaded leads are X or Facebook profile links; none has a verified phone number.
- Market Square's terms do not explicitly allow automated reading. Keep the scanner gentle (once a day, new pages only). Its city filter is browser-only, so Port Harcourt requests must be picked by reading each page's location.
- `globals.css` still holds old `.bottom-nav` rules (overridden by `components/app-nav.css`).
- Firecrawl `firecrawl_job_create` output comes back as files the chat cannot open; `firecrawl_agent` with a schema returns readable data; `firecrawl_scrape` on one URL returns readable markdown. Use plain API calls in code.
- The home page has no sample leads on purpose. Never add invented leads or stats.
- Duplicate feature numbers: 012 (twice), 019 (twice), 022 (twice).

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
