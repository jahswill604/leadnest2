# LeadNest HANDOFF 115 (15 December 2026): Business plan, chunk 1 of 4 (database)

Repo `jahswill604/leadnest2`. Branch `110a-business-plan-database` from `main` (109a to 109e are merged as PR #20). Feature note: `docs/features/110a-business-plan-database.md`. Read Handoff 114 for the project summary.

## Owner decision
Three plans: Free 1 niche; Pro up to 3 niches, N5,000 a month (the 14-day trial gives Pro); Business any number of niches, N10,000 a month (start price, change later when people pay). The owner account has super power: any number of niches and everything allowed. Prices assumed monthly, in naira (confirm).

## Plan: 4 chunks
110a database (built), 110b app code, 110c plan screen and Pricing/FAQ copy, 110d Paystack two prices.

## Built in 110a
Migration `supabase/migrations/20261215210000_business_plan.sql`: `business` allowed as a plan; finish rule lets Business and the owner follow more than 3 niches; trigger has no cap for Business and treats ended Pro or Business as free; `start_trial` refuses someone already on a paid plan. Owner stays `plan = 'pro'` with no end date (unlimited).

## Database status
Migration applied to Supabase project `leadnest` as `business_plan`. Additive: nobody has Business yet and the finish rule only got wider.

## Known issues
- The "Finish" error on the owner account came from missing details (name, business name, area, phone, one social link) AND 9 niches. The 9 niches are now allowed for the owner; the details still must be filled in.
- The trigger error text changed (was "Pay for Pro to follow up to 3"). The app checks the limit itself first, so users should not see it; check in 110b that nothing matches the old text.
- Code still only knows `free` and `pro`: do NOT set anyone to Business until 110b is deployed.

## Next steps
1. 110b: plan type and niche limit by plan (free 1, pro 3, business and owner unlimited), owner by Clerk user id, editor and onboarding read the new limits.
2. 110c plan screen (three cards) and Pricing/FAQ copy.
3. 110d Paystack: two prices in test mode, webhook sets the plan.
