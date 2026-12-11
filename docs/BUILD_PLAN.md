# Build plan: chunks in 9 phases, with specs

Status key: DONE, PARTIAL, TODO, REMOVED. Update this file after every feature.

> **REMOVED ON PURPOSE (owner decision, 2026-12-11): the onboarding step "Tell us about your business" (budget range, what you sell, business name). Chunk 13 no longer exists. Do NOT build it, do not add those fields, do not save those profile columns. See `docs/features/010-remove-business-step.md`.**
>
> **CHANGED RULES (owner, 2026-12-11): freshness is 28 days (not 14); cold leads are never shown; every alert goes both inside the app and to the user's preferred channel. See `docs/features/011-alert-places-and-28-days.md`. Where this file still says 14 days in a place not listed as updated, it is out of date: use 28.**

## 1. The plan

### Phase 1: Foundation
1. Clean up Next.js project: structure and shared style. **DONE** (`1f47ebc`)
2. Clerk: install, middleware, route protection. **DONE** (`ac5da3a`, upgraded to Core 3 in `a386858`)
3. Supabase connection and environment variables. **DONE** (`39376c2`)

### Phase 2: Public website
4. Navbar and footer. **DONE** (`7859637`, hamburger in `e6b7b83`)
5. Home page: hero, how it works, niches. **DONE** (copy still says 14 days; see 14b)
6. Pricing, FAQ, contact sections. **DONE** (pricing and contact are placeholders; FAQ says 14 days, see 14b)
7. About, Privacy, Terms. **DONE** (drafts)

### Phase 3: Auth
8. Sign-up and log-in pages. **DONE** (Clerk components)
9. Forgot password, reset, email verification. **PARTIAL**: Clerk's components include these flows, but they have not been tested end to end
10. Redirects: signed-out users to log-in, new users to onboarding. **DONE** (middleware plus env redirects)

### Phase 4: Onboarding (3 steps, NEXT)
11. Step 1: niche and lead type. **DONE (feature 006)**
12. Step 2: location and neighborhoods. **DONE (feature 007)**
13. ~~Step: budget, what they sell, business name.~~ **REMOVED by the owner. Do not build.** (number kept so other numbers do not change)
14. Step 3 of 3: lead strength (hot, or hot and warm), freshness (28, 14 or 7 days), alert places (in-app always on, email, others coming soon). **DONE (features 009 and 011)**
14b. **Change 14 days to 28 days everywhere.** TODO, do before 15. (a) Database migration: `profiles.window_days` check 1 to 28; `leads` read policy window 28 days. If the AI has no Supabase tool, give the owner the SQL to run in the Supabase SQL editor. (b) Public copy: `lib/site.ts` (STEPS, FAQS, TEMPS: Cold becomes "never shown"), Home, How it works, About, Privacy, Terms, Engine panel and LeadRules components. (c) Update this file's lead rules and the downloadable handoff.
15. Save everything to Supabase. **TODO** (adds the Finish button)

### Phase 5: Database
16. Tables: profiles, leads, saved_leads, alert_preferences, scrape_runs. **DONE**
17. Row level security. **DONE**

### Phase 6: Dashboard
18. Dashboard layout and navigation. **TODO** (placeholder page exists)
19. Lead feed with filters (niche, freshness, score). **TODO**
20. Lead detail page with Save and Contact buttons. **TODO**
21. Saved leads page. **TODO**
22. Settings: edit onboarding choices and notification channels. **TODO**

### Phase 7: Lead engine
23. Check Market Square Africa robots.txt and terms, test one Firecrawl scrape. **TODO**
24. Parse posts and apply filters: Port Harcourt, last 28 days, contact in the post. **TODO**
25. Scoring, labels, duplicate checks. Cold leads (below 50) are rejected, not shown. **TODO**
26. Save leads to Supabase and log each run. **TODO**
27. Daily 24-hour schedule with Vercel Cron. **TODO**
28. Delete or hide leads older than 28 days. **TODO**

### Phase 8: Social connect and alerts
29. Pick connector (Ayrshare or Nango) and add the Connect button. **TODO**
30. Read comments, DMs, mentions from the user's own pages and turn them into leads. **TODO**
31. Matching rule: new lead vs each user's niche, location, settings. **TODO**
32. Send alerts to TWO places: (a) in the app: new `notifications` table with RLS, a bell and unread count in the dashboard, always on; (b) the user's preferred channel: email first, then WhatsApp or Telegram. **TODO**

### Phase 9: Finish
33. Test the whole flow on a phone. **TODO**
34. Deploy to Vercel with all secret keys, production Clerk instance, own domain. **TODO**

Suggested order: 4, 6, 7, 8, 9 (site looks real first, lead engine arrives once a dashboard can show leads).

## 2. Database reference (already applied unless marked pending)

Migration file: `supabase/migrations/20261210000000_leadnest_initial_schema.sql`. User ids are Clerk ids stored as text (for example `user_abc`). RLS policies read the Clerk id from `auth.jwt() ->> 'sub'`.

- `profiles`: `user_id` (pk), `email`, `niches text[]`, `city` (default Port Harcourt), `neighborhoods text[]`, `lead_type` (looking, agent, both), `temperature` (hot, hot_warm, all; the app only writes hot or hot_warm), `window_days` (check is 1 to 14 today; **must become 1 to 28, pending in 14b**), `onboarding_completed`, timestamps. **UNUSED, do not write:** `budget_min`, `budget_max`, `sells`, `business_name` (their onboarding step was removed; leave the columns in place, do not drop them without the owner's say).
- `alert_preferences`: `user_id`, `channel` (email, whatsapp, telegram, push), `destination`, `enabled`, `min_score` (default 80), unique per user and channel. In-app alerts are always on and have no row here.
- `notifications` (**planned, does not exist yet**, chunk 32): `user_id`, `lead_id`, `created_at`, `read_at`; RLS so each user reads and updates only their own rows.
- `leads`: `source`, `source_url` (unique), `post_text`, `poster`, `contact`, `niche`, `area`, `city`, `budget`, `urgency`, `posted_at`, `score` (0 to 100), `temperature` (hot, warm, cold), `fingerprint` (unique), `scraped_at`. Read policy: signed-in users see only rows with `posted_at` in the last 14 days today (**must become 28, pending in 14b**). No write policies (server only, service role). (`leads.budget` is what a lead's post says; it is not removed.)
- `saved_leads`: `user_id`, `lead_id`, `status` (saved, contacted, won, lost), `note`, unique per user and lead.
- `scrape_runs`: `source`, `started_at`, `finished_at`, `checked`, `saved`, `rejected`, `duplicates`, `error`. RLS on, no policies, server only.

## 3. Spec: onboarding (Phase 4)

Route: `/onboarding` (protected). Use a client component with step state; save with Supabase through `useSupabase()` (client) or a server action using `createServerSupabase()`. Create or upsert the `profiles` row keyed by the Clerk user id, then set `onboarding_completed = true` at the end and redirect to `/dashboard`. If a signed-in user with `onboarding_completed = false` opens `/dashboard`, redirect them to `/onboarding`.

**Onboarding has exactly 3 steps:**
- Step 1: niche (multi-select chips: Real estate, Cars, Phones and electronics, Fashion, Home services, Events, Jobs and hiring, Business services, Food and catering) and lead type (Looking to buy or rent, Wanting an agent or seller help, Both) -> `niches`, `lead_type`.
- Step 2: location. City fixed to Port Harcourt for now; optional neighborhoods (preset chips from `AREAS` in `lib/site.ts`; built this way so names match lead areas later) -> `city`, `neighborhoods`.
- Step 3: lead strength (Hot and warm, default; Hot only -> `hot_warm`, `hot`; no cold option), freshness window (28 default, 14, 7 days; never more than 28), where alerts go: in the LeadNest app (always on, shown as a locked card, no database row), Email (ticked by default), WhatsApp and Telegram (coming soon) -> `temperature`, `window_days`, one `alert_preferences` row for email (destination = Clerk account email) only if Email is on.
- **No business, budget, "what you sell" or business name step. Removed by the owner. Never add it, never save those columns.**
- Needs the owner to have connected Clerk to Supabase (HANDOFF section 6) or the writes will be rejected by RLS, and needs migration 14b so `window_days = 28` is allowed.

## 4. Spec: dashboard (Phase 6)

- Lead feed: query `leads` (RLS hides older than the window), filter by the user's niches and neighborhoods by default, never show cold leads, order by `posted_at` desc or `score` desc, paginate. Chips for filters.
- Lead detail: full data, contact shown only to signed-in users, Save button creates a `saved_leads` row, status buttons update it.
- Saved leads: list from `saved_leads` joined to `leads`.
- Notifications: a bell with unread count showing the in-app alerts (chunk 32).
- Settings: edit the onboarding choices (niches, lead type, neighborhoods, lead strength, freshness) and alert places. No business fields.

## 5. Spec: lead engine (Phase 7)

1. **First**: fetch and read https://marketsquare.africa/robots.txt and its terms. If scraping is disallowed, stop and tell the owner. If it offers an API or feed, use that instead.
2. Use the Firecrawl API (key in `FIRECRAWL_API_KEY`) to scrape the site's request or wanted style pages and search results. Study the page structure first with one test scrape.
3. Route: `app/api/cron/leads/route.ts` (GET). Require header `Authorization: Bearer ${CRON_SECRET}` (Vercel Cron sends it when `CRON_SECRET` is set). Add `vercel.json` with a daily cron (Vercel Hobby allows once per day).
4. Use `createAdminSupabase()` (service role) to write `leads` and `scrape_runs`. Upsert with unique `source_url` and `fingerprint` to avoid duplicates.
5. Apply the rules in section 7 below. Delete or hide leads older than 28 days.
6. Log counts honestly in `scrape_runs`.

## 6. Spec: social connect and alerts (Phase 8)

- Connector: Ayrshare (simplest) or Nango (more flexible), owner decides. The Connect button links the user's OWN Facebook, Instagram or X pages. The app reads their comments, DMs and mentions as inbound leads. It must never read other people's private pages or groups.
- Matching: when new leads are saved, find profiles whose `niches` and `neighborhoods` match, whose `temperature` setting allows the lead's label (hot, or hot and warm), and whose freshness window covers the lead; notify once per lead per user.
- Alerts go to two places every time: an in-app notification (always) and the user's chosen channel (email first, then WhatsApp or Telegram).

## 7. Lead rules (from the owner's generate-leads skill, updated by the owner)

The skill file is `Master_lead_improved__generate-leads_.skill` (a zip with `SKILL.md`, `references/*.md`, `scripts/build_queries.py`). Ask the owner to upload it if you need the full text. Rules to enforce in code:

1. Public pages only. No logins, private groups, DMs or bypassing blocks or paywalls.
2. Never invent or guess any field. Missing means `Not found`.
3. Reach rule. On normal (non-social) websites a lead counts only if the post itself shows a direct contact (phone, WhatsApp or email) written by the poster. No contact means reject. Never look up, enrich or borrow a contact from anywhere else. For social sources a profile link or handle to message is enough.
4. Date must be verifiable and inside the window (**28 days** in this app, owner decision). Unverifiable date means it cannot be HOT.
5. Real individuals only. Reject agent adverts, developer or brand posts, listings, bots, job posts, news, and agents posting 'my client needs X'. Third-party seekers ('my cousin is looking for...') are allowed if the post is a direct request and the reach rule passes.
6. No duplicates: dedupe by URL, phone number and near-identical text.
7. Score 0 to 100: clear action ('I need or want to buy, rent or sell') +30; urgency or timeline +20; budget or price +15; specific area and property type +15; contact given or asks for DM or WhatsApp +10; posted within the last 7 days +10. **HOT 80 to 100, WARM 50 to 79. Below 50 is COLD and is never shown or alerted (reject it).**
8. Be honest about counts. Report what was really checked, saved, rejected and duplicated.
9. Rejection reasons to track: wrong city, agent or brand or listing, not reachable, no date or too old, duplicate, not a real intent, bot, too weak (cold).
10. Do not store personal lead data anywhere except the `leads` table. Show lead contacts only to signed-in users. Honour removal requests.

## 8. Features to add after the plan (ideas, not yet requested)

More cities and sources, paid plans and billing, email digests, lead status pipeline, CSV export, admin view of `scrape_runs`, closing the mobile menu on tap.
