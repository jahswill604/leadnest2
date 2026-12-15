# Feature 110a: Business plan, database (chunk 1 of 4)

Owner decision (15 Dec 2026): three plans. Free 1 niche. Pro up to 3 niches, N5,000 a month; the 14-day trial gives Pro. Business any number of niches, N10,000 a month (starting price). The owner account has super power: any number of niches, everything allowed.

## Chunks
1. 110a database (THIS): migration `20261215210000_business_plan.sql`.
2. 110b app code: plan type, niche limit by plan, owner by user id, editor and onboarding use it.
3. 110c plan screen with three cards, Pricing and FAQ copy.
4. 110d Paystack: two prices (test mode first), webhook sets `pro` or `business`.

## What 110a does
- `profiles.plan` accepts `business`.
- Finish rule (step 5): Free and Pro need 1 to 3 niches; Business and the owner (plan `pro` with no end date) need 1 or more.
- Trigger: Business has no niche cap; ended Pro or Business counts as free; server setting Business stamps the plan choice.
- `start_trial` refuses a person already on a paid plan.
- Owner super power in the database is unchanged: plan `pro` with no end date.

## Not done here
No app code. The code still only knows `free` and `pro`, so Business cannot be sold or shown until 110b to 110d.
