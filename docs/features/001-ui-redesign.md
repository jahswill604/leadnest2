# 001 UI redesign and multi-page site

Date: 2026-12-11. Commit: `4a69666`.

## What was made
A full visual redesign following the owner's request for a professional, researched design, plus the home site split into several real pages.

## Files added or changed
- Changed: `app/globals.css` (new tokens and classes), `app/layout.tsx` (fonts), `app/page.tsx`, `app/about/page.tsx`, `lib/site.ts` (nav links, steps, niches, FAQ), `components/Navbar.tsx`, `Footer.tsx`, `AppHeader.tsx`.
- Added: `components/Logo.tsx`, `NavLinks.tsx`, `MobileMenu.tsx`, `PageHero.tsx`, `CtaBand.tsx`, `LeadPreview.tsx`, `LeadRules.tsx`.
- Added pages: `/how-it-works`, `/niches`, `/pricing`, `/faq`, `/contact`.

## What the user sees
- New teal and ink look, two new fonts, a lead-preview hero, facts row, steps, keep and leave-out lists and a closing call to action.
- The home page is now short; details moved to their own pages. Navigation links go to pages (not anchors) and run left to right after the logo.
- Signed-in people see only Dashboard and the profile button, with no menu toggle (the toggle belongs to signed-out visitors).
- Mobile menu is a full-width panel that closes on tap, page change and Escape.

## Decisions and why
- Separate pages per topic: matches 2026 SaaS guidance and makes each page easier to scan.
- Pricing and sign-up stay visible in the header.
- Sample leads are labelled as illustration (honesty).
- Avoided generic AI-design tells (see `docs/DESIGN_SYSTEM.md` section 1).

## Owner must do
Check the new deployment on the phone (commit `4a69666`). If the Vercel build fails, send the log. Open tasks from `HANDOFF.md` section 6 still apply.

## Next
Phase 4 onboarding (chunk 11, step 1: niche and lead type). Note: the dashboard and onboarding placeholders still use basic styling; restyle them as part of Phases 4 and 6.
