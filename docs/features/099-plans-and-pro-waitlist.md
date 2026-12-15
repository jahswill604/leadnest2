# Feature 099: plans, Plan card and Pro waitlist (15 December 2026)

Why: a new account that was not Pro could pick several niches. There was no plan system.

## 099 (earlier commit, first called 085a by mistake)
- `profiles.plan` (`free` or `pro`, default `free`). Migration `20261215000000_profile_plan_niche_limit.sql`.
- Trigger `profiles_enforce_plan`: signed-in users can never set or change their own plan; a free profile cannot save more than 1 niche. Existing multi-niche accounts keep their niches until they change them.
- `lib/plans.ts`, `app/onboarding/actions.ts` (server check), onboarding screen (free = single pick).
- Copy: Pricing, FAQ, How it works.

## 099a (this commit)
- Table `pro_waitlist` (`user_id` pk, `email`, `created_at`), row level security: a user reads, adds and removes only their own row. Migration `20261215010000_pro_waitlist.sql`.
- Settings: new Plan card (Free list, Pro list, no price shown, "Notify me when Pro opens" button). Pro and the owner account see "Pro".
- Pricing: the Pro card button "Notify me" opens Settings (sign-in first if needed).
- Owner account (`ADMIN_USER_IDS`) is always Pro: set with the admin client on the first save; the onboarding and Settings screens treat it as Pro.
- NOT built: "admin sees every niche in the feed without choosing" (the owner can follow any number of niches).

Checked: database trigger tested as a signed-in user (blocked 2 niches, plan stays free, rolled back). The Vercel build is the type check; `npm test` and `tsc --noEmit` were not run in this session.
