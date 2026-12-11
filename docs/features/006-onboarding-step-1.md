# 006 Onboarding step 1: niche and lead type (chunk 11)
Date: 2026-12-11.

## What was made
`components/OnboardingWizard.tsx` (client): step state, "Step 1 of 4" progress bar, Back and Continue. Step 1 asks "What do you sell or offer?" (multi-select niche tiles from `NICHES`, at least one required, inline error) and "Which leads do you want?" (radio cards: looking, agent, both; default looking). `app/onboarding/page.tsx` now renders it. Styles: end of `globals.css`.

## Decisions and why
- Answers are kept in `sessionStorage` (draft) until chunk 15 saves to Supabase. This avoids writing to the database before Clerk is connected to Supabase.
- Steps 2 to 4 show a short "coming next" panel so Continue and Back are already wired.
- Accessible: tiles are toggle buttons (`aria-pressed`), lead types are a radiogroup, progress bar has `aria-valuenow`, error uses `role="alert"`.
- Lead type values match the DB: `looking`, `agent`, `both`.

## Tested
`tsc` passes; in a stubbed preview at 390px: empty Continue shows the error, tiles and radio toggle, Continue reaches step 2, no horizontal scroll.

## Owner must do
Try it on the phone: Preferences tab, or sign up fresh. Still open: connect Clerk to Supabase (needed for chunk 15) and roll the Clerk secret key.

## Next
Chunk 12: location (Port Harcourt fixed) and optional neighborhoods.
