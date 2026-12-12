# LeadNest handoff (START HERE)

Entry point for any AI agent or developer taking over. Read this, then the files in `docs/`. If two documents disagree, **this file wins**.

_Last updated: 2026-12-11. Latest code: feature 032 (query generator: 96,000 short X queries, 12,000 per niche, plus the same for public web search; lazy seeding), feature 031 (X post batch: Alexandria search, parser, social handler), feature 028 (queue consumer `runQueue`), on top of feature 027 (job queue tables, Market Square slice runner, owner control page `/admin`), chunk 19 (lead feed), feature 021 (cold leads), 022 (onboarding Finish on the server), chunks 24 and 25 (engine library), 025, 026. Latest feature notes: `032-query-generator.md`, `031-x-post-batch.md`, `030-search-method-from-skill.md` (search method taken from the owner's generate-leads skill; read it before any search work), `028-queue-consumer.md`, `027-job-queue-and-owner-control.md`, `026-parser-real-page-check.md`, `025-lead-engine-repair.md`, `022-lead-engine-parse-score.md` (023 is out of date), `021-cold-leads-visible-28-days.md`._

## 1. One-minute summary

LeadNest finds fresh requests from real people in **Port Harcourt, Nigeria** and alerts signed-in users when one matches their niche. The engine will read public social media (Facebook, Instagram, TikTok, X, Reddit and more) and 1,000+ public websites per niche with Firecrawl, in batches (section 8, rule 7), keeps only leads from the last **28 days** that pass the contact rule, scores them, shows hot, warm and quality cold ones, stores them in Supabase and shows them in a dashboard filtered by each user's niches. Alerts (hot and warm only) go to the user's preferred place AND inside the app. Later: notifications, and a one-click connect for the user's OWN social pages (never other people's private pages).

Owner: **Clyde**, iPhone only, dictates messages, builds one small chunk at a time.

## 2. Read order

1. `HANDOFF.md` (this file)
2. `docs/PROJECT_HISTORY.md` (how it started, decisions, problems; events up to commit `e6b7b83`)
3. `docs/DESIGN_SYSTEM.md` (the complete current look, layout and copy; the lead feed classes `lf-*` are described in feature 019)
4. `docs/BUILD_PLAN.md` (chunks, specs, lead rules, database reference; NOT yet updated for the batch engine, see note 027)
5. `docs/WORKFLOW.md` (tools, push routine, communication, troubleshooting)
6. `docs/features/` (one file per finished feature, newest last; read the latest one)

## 3. The routine after EVERY feature (owner requirement)

1. Build one chunk and **push to `main` immediately**.
2. Create a NEW file `docs/features/NNN-short-name.md` (template in section 10). The next free number is **033**.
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
- **Exception (owner, 2026-12-11): for the lead engine, lead quantity and quality beat saving Firecrawl credits.** No daily credit cap. Skip only what is certainly useless.
- **Firecrawl credits (checked against docs.firecrawl.dev/billing, 2026-12-11):** the free plan gives 1,000 credits per MONTH (monthly reset, no rollover), 10 requests per minute on scrape, map and search, no pay-as-you-go; at zero, requests return HTTP 402 until the reset. Paid plans: Hobby 5,000, Standard 100,000, Growth 500,000, Scale 1,000,000 credits a month. Search is 2 credits per 10 results; a scrape is 1; an x.com post or profile lookup is 5 per the billing page (the Alexandria X search cost is unverified). The owner first thought the limit resets every 12 hours; that does not match the docs, so **do not code or plan any 12-hour rule.** His plan is not known yet; ask.

## 5. Status snapshot

| Area | Status |
|---|---|
| Foundation (Next.js 15, TypeScript, CSS tokens, fonts) | Done |
| Clerk Core 3 auth | Done. Clerk is connected to Supabase (session token has `role = authenticated`) |
| Supabase project and schema with RLS | Done. 28-day migration applied (feature 014). Cold leads policy and daily delete job (feature 021). Engine tables applied (027) |
| Public site | Done. Copy says cold leads are shown and removed after 28 days |
| Onboarding | Done, 3 steps. Finish saves through a server action (feature 022, `70e08cf`). Not tested on a phone |
| Dashboard shell and navigation | Done (016, 017) |
| Lead feed (chunk 19, feature 021) | Done. Chips All, Hot, Warm, Cold. Cold needs score 50 or more |
| Lead detail, saved leads, editable settings | Not started (chunks 20 to 22) |
| Lead engine | Library in `lib/engine/` (024 to 026). Feature 027: tables `engine_control`, `scrape_jobs`, `sources`, `rejected_items`, `engine_events`; `runMarketSquareSlice(jobId?)` (20 pages per call); `/admin` owner page with Pause, Resume, Stop everything, Stop this job, alerts; auto-pause on 100 credits in a slice or 5 scrape failures in a row. **Feature 032 (`238e159`): query generator. `query-gen.ts` makes 12,000 short queries per niche for social and 12,000 for public web (96,000 each; verified by tests: 3 to 8 words, unique). `query-places.ts` holds Port Harcourt (44 areas); a new state is one new entry. `seed.ts` adds 1,000 queries per slice to `sources` (cursor row `x:seed:cursor`). Web queries exist but no handler uses them yet. Not run live.** **Feature 031 (`47182d4`): the `social` batch runs X. `searchXPosts` (Firecrawl Alexandria `x-com/posts/search` over `POST /v2/scrape`), `parseXPost` (`social.ts`), `runXSlice` (`social-run.ts`): 8 due queries per call, productive first, stored in `sources`. Verified: `tsc` clean, 23 tests pass (one with a real X post); not run live. Feature 028 (`e136afc`): `lib/engine/queue.ts` `runQueue()`: skips while paused, fails jobs stuck running over 15 minutes, keeps one job per batch waiting, claims up to 3 waiting jobs that have a handler and runs them together; `app/api/engine/run` (needs `CRON_SECRET`) calls it.** NOT scheduled (no `vercel.json`), NOT tested live. Not built: Facebook excerpt parser, Instagram and TikTok, source discovery and per niche website batches, per-job Restart |
| Social connect and notifications | Not started |
| Production launch | Not started |

**Next step:** (1) owner tells the AI his Firecrawl plan and sets `ADMIN_USER_IDS`, then checks `/admin`. (2) Chunk 27: `vercel.json` cron plus credit aware running: on HTTP 402 or a credit alarm pause with the reason "Firecrawl credits used up" and wait for the owner (credits come back at the monthly reset or after an upgrade); add a monthly credit budget for the engine sized to his plan so it spends the best queries first. With 8 queries per slice a full pass of 96,000 takes months, so also raise the slices per hour or run searches in parallel (see feature 032, honest numbers). (3) Facebook excerpt parser (note 030, item 4), then source discovery and website batches per niche using `plan('web')`. (4) Per-job Restart on `/admin`. (5) Relabel by age (chunk 28). (6) Owner message by email or phone when the engine pauses (needs the owner to choose a channel).

## 6. Owner-only open tasks

1. **Roll the exposed keys.** The Clerk dev secret key sits in `.env.production` in the public repo. Note 023 also says the Clerk, Supabase service role and Firecrawl keys were exposed. Roll them, set new values in Vercel, redeploy; then the AI deletes the line from `.env.production`.
2. Vercel variables `SUPABASE_SERVICE_ROLE_KEY`, `FIRECRAWL_API_KEY`, `CRON_SECRET`: note 023 says added on 2026-12-11 (not verified). Never paste secrets in chat.
3. **Add Vercel variable `ADMIN_USER_IDS`** = the owner's Clerk user id (the AI gives it in chat), redeploy, then open `/admin` on the phone. Without it `/admin` shows 404 for everyone.
4. Check the latest Vercel deployment; if red, send the error line.
5. On the phone: sign in, finish onboarding, tap Finish (feature 022). If it fails send the Vercel log line `saveOnboarding failed`. Then open `/dashboard` and report what you see, including cold leads.
6. Choose the **social connector** (Ayrshare or Nango) before Phase 8, and a channel for engine alerts (email, Telegram or WhatsApp).
7. Give a real support email for `lib/site.ts` (`contactEmail`).
8. Decide real pricing. Have a lawyer review Privacy and Terms.
9. Optional: courtesy email to support@shopeen.com saying LeadNest reads its public request pages once a day.
10. Decide on leads with niche `Other` (add niches such as Beauty and wellness, Pets, Gifts, or leave them out) and whether the 2 held health posts may be added (feature 020).
11. Confirm the cold quality line (built at 50, rule said 30) and whether a lead exactly 28 days old should still show (feature 021).
12. Tell the AI which Firecrawl plan he is on (free, Hobby, Standard...). If a limit clears after 12 hours, check the dashboard (firecrawl.dev/app, API keys page) for a per day key spend limit or a rate limit.

## 7. Known issues and risks

- Still unverified on real pages: the BUDGET format, the exact way a Port Harcourt page writes its city, and whether the sitemap has `lastmod`. Verified in 026: URL pattern `/requests/x-<id>/<slug>`, `Category · City` line, `LOCATION **x**`, `POSTED **ISO**`, the X link, and `HR & recruitment` for job posts.
- Market Square is nationwide. The 12 newest requests on the home page included none from Port Harcourt, so most scraped pages will be rejected. The runner does not pre-filter by slug yet.
- Firecrawl may return cached copies; `firecrawl.ts` sends a 1 hour `maxAge`.
- X search cost per call is unverified: the billing page says 5 credits for an x.com post or profile lookup, a third-party article said 30, the tool once showed 3. `scrape_jobs.credits_used` of the first live run shows the truth. The X slice alarm is 300 credits. **At 5 credits, 96,000 queries are about 480,000 credits per full pass. At 8 queries per slice and one slice every 30 minutes (about 384 a day) one pass takes months; productive queries run first so the best ones repeat daily. The free plan has only 1,000 credits a month.**
- `app/api/engine/run` has `maxDuration` 60 seconds; a slice of 20 sequential scrapes may run longer on a Hobby plan. Watch the first live run (feature 028).
- Chunks 24 and 25 were built by two agents and the second overwrote the first. Fixed in 025. Note `023-lead-engine-library.md` is out of date; follow 022 (engine) and 025, 026.
- Clerk dev secret key is in `.env.production` in a public repo (6.1).
- The AI sandbox CAN clone the public repo and run `npm install`, `npx tsc --noEmit` and `npm test` (checked 2026-12-11: tsc clean, 23 tests pass). `next build` cannot run there (Google Fonts is blocked); Vercel builds it. Do the clone, `tsc` and tests before every push. (In some chats the sandbox has no network; then check new plain files with `tsc` and Node type stripping and say what was not run.)
- If saving fails, suspect the Clerk to Supabase link first. The dashboard gate fails open.
- Stored `temperature` is a snapshot at load time. The feed label follows the lead's age. Chunk 28 should relabel stored rows daily.
- The SQL window is exactly 28 days (hidden and deleted at 28 days old). The owner described day 29.
- **Feed will go empty:** pg_cron deletes old leads daily and nothing runs the engine until the cron is scheduled (chunk 27).
- Leads with niche `Other` are invisible to every user until niches are added.
- Contacts on the 35 hand-loaded leads are X or Facebook profile links; none has a verified phone number.
- Market Square's terms do not explicitly allow automated reading. Keep the scanner gentle. Its city filter is browser-only, so Port Harcourt requests must be picked by reading each page's location.
- Facebook, Instagram and TikTok often hide comments from logged-out visitors, so public-only scraping will see only part of them. Official platform rules also limit what a connector can read (Facebook Groups access was cut back in 2024; check before building Phase 8).
- `globals.css` still holds old `.bottom-nav` rules (overridden by `components/app-nav.css`).
- Firecrawl `firecrawl_job_create` output comes back as files the chat cannot open; `firecrawl_agent` with a schema returns readable data; `firecrawl_scrape` on one URL returns readable markdown. Use plain API calls in code.
- The home page has no sample leads on purpose. Never add invented leads or stats.
- Duplicate feature numbers: 012 (twice), 019 (twice), 022 (twice).
- `lead.ts` `AREAS` has 15 areas, `query-places.ts` has 44. The lead's `area` is only filled from the 15; unify them when next touching `lead.ts`.
- `sources` holds one non query row (`x:seed:cursor`, kind `cursor`); skip it when counting sources.

## 8. OWNER DECISIONS: removed things and changed rules (read before building)

**REMOVED, DO NOT BUILD:** the onboarding step "Tell us about your business" (budget range, what they sell, business name). Never add it back, never save `budget_min`, `budget_max`, `sells` or `business_name`. Also removed: any 12-hour Firecrawl reset rule (it does not match Firecrawl's docs).

**CHANGED RULES (owner), these replace anything older:**
1. **Storage window is 28 days.** Leads are deleted after 28 days (a daily database job does this). No freshness choice anywhere (no 14 or 7 day options in onboarding, settings or filters).
2. **Freshness decides the label.** Age up to 7 days is hot, 8 to 14 days is warm, 15 to 28 days is cold. **Cold leads ARE shown (owner, 2026-12-11), labelled Cold, as long as they are quality leads (score 50 or more). Cold leads are never alerted.** The old 'HOT 80 to 100, WARM 50 to 79' rule is replaced. Score = intent plus freshness (formula in feature 020). Users choose Hot only or Hot and warm, default Hot and warm; Hot only users see hot only. No 'All leads' option.
3. **Every alert goes to two places:** inside the app (always on) and the user's preferred channel (email now; WhatsApp and Telegram later).
4. **Step 2 neighborhoods** are a collapsible dropdown, closed by default, optional. City is fixed to Port Harcourt.
5. **CONTACT RULE (updated 2026-12-11).** Facebook, Instagram, TikTok and X: the poster's profile link is enough (contact field); also list a phone number written in the post. Reddit and similar social or forum sites, and all public websites: list ONLY if the post has a direct contact (phone, WhatsApp or email); otherwise do not list. Market Square requests marked 'From X' count as social (contact = `https://x.com/<handle>`). Never look up or borrow a contact from elsewhere.
6. **Owner brief for searches (2026-12-11):** search social media (posts, comments, reels, X) and public websites; list post content, intent, date and profile; Port Harcourt only; the owner's skill file is a guide, his instructions win; ask him when unclear.
7. **BATCH ENGINE (owner, 2026-12-11).** Port Harcourt only for now. Work in batches per niche: social media first (all platforms: Facebook, Instagram, TikTok, X, Reddit and any other where people post), then public websites (1,000+ sources per niche), then the next niche; 2 or 3 jobs at once. Quality over credits: search to discover, scrape to read, scan comments (also under posts not about the niche); skip only what is certainly useless (already seen, clearly another city, job post) and keep a reason for every rejection; no daily credit cap. The `sources` list grows with every run; EVERY source is searched every cycle, sources with more leads first and quiet ones last. **PUBLIC content only: never log in, never read private pages or groups, never auto-join groups.** Owner control: the engine pauses itself on an alarm and alerts the owner; the owner chooses Pause, Resume or Stop on `/admin`; nothing is deleted. Later (Phase 8): users connect their OWN pages through an official connector; leads from a user's own page are shown only to that user.
8. **QUERY VOLUME (owner, 2026-12-11).** Short queries: 10,000+ per niche, for social search, public page search and every other search; more are generated for each new state added later (feature 032: add a `PLACES` entry).
Details: features `011`, `012`, `013`, `014`, `018`, `019`, `020`, `021`, `027`, `028`, `030`, `031`, `032`.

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

Secrets live only in Vercel environment variables (`CLERK_SECRET_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `FIRECRAWL_API_KEY`, `CRON_SECRET`, `ADMIN_USER_IDS`). Public values are in `.env.production`.
