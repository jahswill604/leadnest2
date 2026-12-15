# Feature 105: Pay for Pro with Paystack (test mode)

Branch `105-paystack-pro-test`. Not merged. No real money: it runs on a Paystack TEST key.

## What it does
- Settings, "Your plan": a free account sees "Pro: ₦5,000 for 30 days" and a "Pay for Pro" button. In test mode it says "Test mode: no real money is taken."
- The button (server action `app/dashboard/settings/pay-actions.ts`) starts a Paystack payment and sends the person to Paystack's page. The user id comes from the Clerk session.
- Paystack calls `POST /api/paystack/webhook`. That route is the ONLY place an account becomes Pro. It: checks Paystack's signature, asks Paystack to confirm the payment, checks status, NGN and amount (at least ₦5,000), claims the payment reference once (table `payments`), then sets `profiles.plan = 'pro'` and `profiles.plan_expires_at`.
- Pro lasts 30 days from payment. A payment while Pro is still running adds 30 days to the current end date.
- After the 30 days the account counts as Free (`effectivePlan` in `lib/plans.ts`, and the database trigger for the niche limit). No cron job is needed. Accounts the owner set to Pro by hand have no end date and never run out.

## Files
- `supabase/migrations/20261215030000_pro_payments.sql`: column `plan_expires_at`, table `payments` (RLS on, no policies), trigger updated. NOT applied yet: the owner or the next session must apply it.
- `lib/plans.ts` (one plan system, extended): price, days, `effectivePlan`.
- `lib/paystack.ts`, `app/dashboard/settings/pay-actions.ts`, `app/api/paystack/webhook/route.ts`, `app/dashboard/settings/page.tsx`, `.env.example`.

## Owner steps
1. Apply the migration in Supabase.
2. Vercel, Settings, Environment Variables: add `PAYSTACK_SECRET_KEY` (test key). Redeploy.
3. Paystack dashboard, Settings, API Keys and Webhooks: set the Test webhook URL to `https://leadnest2-lk9j.vercel.app/api/paystack/webhook`. The callback URL is sent with each payment, so the dashboard callback can stay "Not set".
4. Pay with a Paystack test card on the Settings page.

## Tested (in the build container)
- `tsc --noEmit`: no errors.
- Signature check with a dummy key: a correct signature passes; a changed body, a missing signature and a wrong length all fail.
- `effectivePlan`: pro with no end date is pro; pro with a future end is pro; pro with a past end is free; free is free.

## NOT tested
- `next build` (the container cannot reach Google Fonts). The Vercel preview build is the real check.
- A real Paystack payment, the webhook against Paystack, and the migration on the real database. Nothing was run against Supabase or Paystack.

## Known limits
- Pro still means "more than one niche" only (unchanged `nicheLimit`). Business, trial, yearly, alerts are later chunks.
- A payer with no profile row (onboarding not finished) gets a 500 from the webhook so Paystack retries; the Pay button only shows once a profile exists.
- No receipt email and no "payments" page yet.
- `HANDOFF.md` on `main` still starts with Handoff 97 (the 104 pointer pull request is not merged). It was not changed here.
