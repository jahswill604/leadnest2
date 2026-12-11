# 004 Mobile-first polish
Date: 2026-12-11.

## What was made
- Signed-out phones: sticky bottom "Create free account" bar (signed-in: "Go to your dashboard"); header shows only logo and menu button.
- Signed-in phones: bottom tab bar (`BottomNav`: Leads, Preferences, Help) for thumb reach; desktop keeps header links.
- Full-screen mobile menu sheet with 60px rows, page scroll locked while open, actions pinned at the bottom.
- Home: shorter hero, full-width stacked buttons, swipeable step cards (scroll snap), compact 2-column niche tiles, tighter section spacing, bigger FAQ and footer tap rows.
- Safe-area insets (`viewport-fit=cover`, `env(safe-area-inset-bottom)`), theme colour, tap highlight and press feedback.
- Bug fixed: `.section` padding shorthand removed the side padding of containers below 1160px.

## Decisions and why
Bottom nav and sticky CTA follow thumb-zone best practice; backdrop-filter is off on the mobile header because it traps `position: fixed` children (the menu sheet).

## Files
`components/BottomNav.tsx` (new), `AppHeader`, `SiteShell`, `Navbar`, `MobileMenu`, `app/layout.tsx`, `app/page.tsx`, `app/globals.css` (mobile layer at the end).

## Owner must do
Check on the iPhone: signed-out home, menu, signed-in dashboard tab bar.

## Next
Phase 4 chunk 11: onboarding step 1.
