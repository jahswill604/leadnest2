# 094 Launch polish (audit pass before public launch)

Merged into `main` on 15 December 2026 (pull request #1, merge commit 7c22d92), together with the feed redesign (093). Not tested on a phone.

## Lead feed (`app/dashboard/page.tsx`)
- Filters with nothing to filter are hidden: a category, freshness option or top stat with 0 leads is not shown (unless it is the selected one, so it can be cleared). A row with only one useful choice is hidden too.
- A person with no leads yet sees "Your lead feed" and one clear empty state, with no search box and no filters.
- Separate messages for: could not load, no leads yet, no leads match these filters.

## Onboarding (`components/OnboardingWizard.tsx`, `app/onboarding/*`)
- Pre-filled when editing from Settings (before, "Change your answers" opened a blank form and the old answers were lost if the person quit). Buttons: Cancel and Save changes.
- Removed "Which leads do you want?" (looking / agent / both): nothing used it. The column `profiles.lead_type` is no longer written (DB default stays).
- Removed the email alert tick box: no email is ever sent. Step 3 now says alerts are coming soon. `alert_preferences` is no longer written.
- Step 3 title was "Which leads should alert you?" but the choice changes what the feed SHOWS. Now "How strong should your leads be?".
- Draft saved in sessionStorage only for new people; unknown values are dropped.

## Settings, Saved, navigation
- Settings: lead preferences, account (email, sign out, contact), "Edit preferences".
- (Saved was hidden in the first 094 pass; feature 095 builds it for real and brings the tab back.)

## Honest copy
- No page says LeadNest alerts or notifies you any more (nothing sends alerts yet). Home, About, How it works, Pricing, sign-up side panel, call-to-action band, Privacy, site description.
- Sign-up panel said "last 14 days"; everything else says 28. Now 28.
- Removed the internal "Draft policy / draft terms, have a lawyer review" notes from the public Privacy and Terms pages. A lawyer should still review them.

## Other
- `lib/engine/business.test.ts`: import ended in `.ts`, which `tsc` rejects (TS5097). Removed the extension.

## Checked
- `npx tsc --noEmit`: clean. `npm test`: 248 pass (with 095). `next build`: passes in a scratch copy with the Google font stubbed (no internet in the sandbox). Vercel production build of the merge (7c22d92): READY.
- NOT checked: a phone, a live sign-up with Clerk, a live Supabase read.
