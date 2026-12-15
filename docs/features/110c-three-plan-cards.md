# Feature 110c: three plan cards, copy (chunk 3 of 4)

Builds on 110b. Chunks: 110a database, 110b app code, 110c plan cards and copy (THIS), 110d Paystack two prices.

## What changed
- `lib/plan-copy.ts` (new): the points for Free, Pro and Business typed once, and `BUSINESS_OPEN` (false until 110d).
- Onboarding plan step: a third card, Business (N10,000 for 30 days, any number of niches), with a disabled "Opens soon" button.
- Settings plan card: Business is shown to everyone who is not on it (not the owner), "Opens soon".
- Pricing page: three cards (Free, Pro, Business), new heading and text, small CSS file `app/pricing/pricing-110c.css`.
- `lib/site.ts`: FAQ answers (Is it free, How many niches) and the "Choose your niche" step now use the real plan limits and prices; new FAQ "What happens after the free trial?".

## Not changed on purpose
- Dashboard ended screen (`app/dashboard/page.tsx`): still says Pro for an ended Business plan. Nobody can be on Business yet; fix it in 110d with the payments.
- Nothing can be paid for on Business yet.
