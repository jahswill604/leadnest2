# Handoff 01: Production readiness, Stage 1 (audit)

Date: 2026-12-18
Branch: `production-readiness` (nothing here has been merged to `main` or applied to production)
Scope of this stage: READ-ONLY. No code, database, secret, DNS or Paystack change was made in this stage.

## Rule for every stage
Each stage ends with a handoff file in `docs/handoff/` (this folder), numbered in order: what was checked, what was found,
what was changed, what was tested (with the real result), what is still open, and what the owner must do.

## What was checked in this stage
- Live Supabase project `leadnest` (`ppnarptiwftdgkwstklt`): tables, row level security (RLS), policies, table grants,
  functions and their execute rights, triggers, indexes, linter warnings, payments, engine job history.
- Repo files read: `middleware.ts`, `app/api/paystack/webhook/route.ts`, `lib/paystack.ts`, `app/api/engine/run/route.ts`,
  `app/dashboard/layout.tsx`, `app/dashboard/page.tsx`, `app/dashboard/lead/[id]/page.tsx`, `lib/lead-view.ts`,
  `lib/feed-scope.ts`, `lib/supabase/admin.ts`, `.env.production`, onboarding `flow-actions.ts`, migrations list.

## NOT yet checked (continues in Stage 1b)
Frontend pages on mobile and desktop, every server action (`lead-actions.ts`, `comment-action.ts`, settings, admin),
`lib/billing.ts` and the checkout/initialize code, `lib/plans.ts`, `next.config.ts` contents, Clerk dashboard settings,
Vercel deployment and runtime logs, the engine internals (`lib/engine/*`), GitHub Actions heartbeat, privacy/terms pages,
unused dependencies, accessibility.

## Findings

### Critical
1. **Payment can be granted twice.** `app/api/paystack/webhook/route.ts` claims the reference with an insert; if a second
   request arrives while the first is still "pending", it gets a unique-key error (23505), sees status is not "applied"
   and carries on to add days again. Also, the profile update and the "applied" mark are two separate writes, so a failure
   between them makes a retry add days again. Profile read-then-update is also not atomic.
   Fix (Stage 3): one atomic database function (single transaction, row lock on the payment reference).
2. **Any logged-in user can read all leads, including contacts.** Live policy `leads_read_fresh` on `public.leads`
   (role `authenticated`) checks only: `intent_status = 'clear'`, posted in last 28 days, temperature hot/warm or cold with
   score >= 50. It does not check plan, niche, city or expiry. Dashboard filters are cosmetic. The lead detail page reads with
   the user's own login, so direct API calls bypass everything.
   Fix (Stage 2): entitlement-based access (plan, niches, city, expiry, saved leads), contact only for entitled users.
3. **Clerk secret key is committed in a public repo** (`.env.production`, key starts `sk_test_`). Owner must roll the key in
   Clerk, put the new one in Vercel, and remove the line. Not verified whether this has been done.

### High
4. `anon` and `authenticated` roles hold full privileges (SELECT, INSERT, UPDATE, DELETE, TRUNCATE...) on all 28 public tables,
   including server-only ones (`payments`, `firecrawl_keys`, `admin_settings`, `engine_*`, `sources_backup_20261213`).
   Only RLS blocks them today. Fix: revoke, then grant back only what the app needs.
5. Webhook signature uses only the legacy HMAC (no timestamp, no replay protection). No payment intent is recorded before
   redirect. `payments.status` only allows `pending` and `applied` (no failed, refunded, reversed, abandoned). No refund
   handling. `lib/paystack.ts` has no request timeout and does not check `res.ok`.
   Amount check is `>=` (overpayment accepted); the plan comes from Paystack metadata, not a local intent.
6. Engine reliability: `scrape_jobs` = 728 done, 22 failed, 27 stopped, 7 paused. 17 failures say "Cut off: no finish after
   15 minutes". 3 say "X query states could not be read (column sources.last_found_at does not exist)". 2 say "[object Object]"
   (error not stringified). The engine log shows Firecrawl per-minute limit hit repeatedly on a single key (e.g. 12-18 08:05-08:06,
   "3 failures in a row, stopping this step"). Background work runs inside `after()` on Vercel, which is fragile.
7. `next.config.ts` is 127 bytes, so there appear to be no security headers or Content Security Policy (to confirm in Stage 1b).

### Medium
- No index on `leads(city)` or `leads(city, posted_at)`; no index on `payments(user_id)`; foreign-key indexes not yet reviewed.
- Linter: `profiles_check_location` has a mutable search_path; `pg_net` is installed in `public`.
- 17 "auth_rls_initplan" linter warnings on `alert_preferences`, `hidden_leads`, `pro_waitlist`, `profiles`, `saved_leads`.
  (The policies already wrap `auth.jwt()` in a select; re-check after the Stage 2 rewrite.)
- `sources_backup_20261213` holds about 32,000 rows in production with full grants. Needs an owner decision (export, then drop).
- Engine secret is compared with `===` in `app/api/engine/run/route.ts` (not timing-safe).
- The public homepage preview (`app/page.tsx`) reads leads with the service-role key. Acceptable for a public preview, but it
  should move to a narrow read-only database function that returns only preview-safe columns (Stage 2).
- 37 leads have `intent_status = 'unclear'` (hidden from users, correct). Table `unclear_leads` is empty: the review workflow
  is not populated. Check in Stage 4.

### Already good (keep)
- RLS is ON for every public table.
- Trigger `profiles_enforce_plan` stops the browser from changing `plan`, `plan_expires_at`, `trial_*`, `plan_chosen_at`.
- All `SECURITY DEFINER` functions are not executable by `anon` or `authenticated`, and have a fixed search_path.
- Webhook re-verifies the payment with Paystack and checks status, currency and amount.
- Leads older than 28 days and doubtful posts are hidden by policy.

## Live data snapshot (2026-12-18)
- profiles: free 1, pro 2, business 3. payments: 5 rows, all `applied`.
- leads: 1,198 total. clear/hot 539, clear/cold 481, clear/warm 141, unclear/hot 32, unclear/cold 5. 411 posted in the last 7 days.
- rejected_items: 4,035. scrape_jobs: 784 rows. Latest lead scraped 2026-12-18 08:08 UTC.
- engine_control: `paused` false, `auto_mode` true.

## Changes made in this stage
- Created branch `production-readiness` and this file. Nothing else.
- (Separate, earlier today on `main`, outside this mission:) homepage now shows a public lead preview (`app/page.tsx`),
  `/open/[id]` remembers the clicked lead through login, and `app/dashboard/layout.tsx` forwards to it after onboarding.

## Tests run in this stage
None. This stage did not change behavior. Findings 1, 2 and 4 are based on reading live policies, grants and code, not on an
exploit attempt. They will be proven (and the fix proven) with real tests in Stages 2 and 3.

## Owner actions needed
1. Roll the Clerk secret key now (Clerk dashboard > API keys), update it in Vercel, delete the key line from `.env.production`.
2. Approve Stage 2 (lead access lockdown). Database changes will be written as migration files first and applied to
   production only after the owner approves each one.
3. Decide what to do with `sources_backup_20261213` (keep, export, or drop).

## Next stage
Stage 2: lead access lockdown (migration + app changes + tests for Free, Pro, Business, expired accounts and cross-user isolation),
then revoke unneeded table privileges. Write Handoff 02 at the end.
