# Feature 107: Pro Pay button on the pricing page

Date: 15 December 2026.

## What changed
- `app/pricing/page.tsx`: the Pro card no longer says "Coming soon" with a "Notify me" button. It shows the price (from `lib/plans.ts`: 5,000 naira for 30 days) and a "Pay for Pro" button that opens `/dashboard/settings#plan`.
- The Pro points that are not built yet (more cities and sources, alerts, own social pages) are marked "(coming soon)" so nobody pays for something that is not there.
- Settings already had the "Pay for Pro" button (feature 105). No change there.

## How paying works (unchanged)
Pay button -> `startProPayment` -> Paystack page -> webhook switches the plan. Only the webhook marks someone as Pro.

## Not done
- The 14-day trial is NOT built yet, so no page says "14-day trial". That text goes in together with the trial (Handoff 106, chunk 1).
- Not run: `tsc`, the Vercel build, a live payment. The change is page text and two imports from `lib/plans.ts`.
