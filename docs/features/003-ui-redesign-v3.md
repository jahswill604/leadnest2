# 003 UI redesign v3 (lead generation look)
Date: 2026-12-11. Commit: see git log ("UI redesign v3").

## What was made
Full redesign, driven by the UI UX Pro Max skill (github.com/nextlevelbuilder/ui-ux-pro-max-skill, downloaded and run: `search.py --design-system`). Result: Minimalism and Swiss style, trust blue, one orange call-to-action colour, Plus Jakarta Sans, light only.
- Home: dark navy hero with the "LeadNest engine" pipeline (scan, verify, score, alert) instead of dummy leads, key-facts strip, 3-step cards, niche tiles with icons, lead score breakdown (the real 0 to 100 rules), kept and left-out rules, sources, neighborhoods, closing band.
- **Signed-in fix:** new `AuthCta` shows "Create free account" only to signed-out visitors; signed-in users see "Go to your dashboard" (hero, closing band, pricing). `CtaBand` text also changes.
- Inner pages get a navy banner (`PageHero`), dark footer, restyled FAQ, pricing, niches (icons), steps.
- Sign in and sign up use a split layout (`AuthShell`); Clerk is themed blue.
- Dashboard and onboarding placeholders restyled (empty state and checklist); `AppHeader` has Dashboard and Preferences links.

## Files
Added: `components/Icon.tsx`, `AuthCta.tsx`, `Engine.tsx`, `AuthShell.tsx`. Removed: `LeadPreview.tsx`. Changed: `app/globals.css` (rewritten), `app/layout.tsx`, `app/page.tsx`, pricing, niches, dashboard, onboarding, sign-in, sign-up, `Logo`, `Footer`, `CtaBand`, `PageHero`, `LeadRules`, `AppHeader`, `lib/site.ts` (icons, SCORE_PARTS, TEMPS, AREAS).

## Decisions and why
- No fake leads or invented numbers anywhere: the hero explains the real pipeline and rules. Builds trust.
- Light only (dark mode removed): the skill advises against dark default; navy bands give contrast and one consistent look.
- Orange is the only CTA colour; blue is structure and links. Orange text-on-button is dark for 4.5:1 contrast.
- Tested here: `tsc` passes, pages rendered in a stubbed preview (signed-out and signed-in, desktop and 390px mobile, no horizontal scroll). The real `next build` could not run here because Google Fonts is blocked in the sandbox; Vercel will build it.

## Owner must do
Open the Vercel deployment on the phone, check signed-out and signed-in home. If the build fails, send the Vercel log.

## Next
Phase 4 chunk 11: onboarding step 1.
