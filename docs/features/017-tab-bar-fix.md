# 017 Phone tab bar fix
Date 2026-12-11. Commit: see `git log` (message starts with 'Fix phone tab bar').

Why: chunk 18 added a 4th tab (Leads, Saved, Settings, Help) but the CSS in `globals.css` still had `grid-template-columns: repeat(3, 1fr)`, so the 4th tab dropped onto a second row. The bar also only showed up to 700px wide, so tablets (701 to 900px) had no signed-in navigation at all, and the active tab used a padding hack on the icon.

What changed: `components/app-nav.css` now holds the tab bar styles (selectors start with `nav.bottom-nav` so they beat the old `.bottom-nav` rules in globals.css; the old rules are now dead and can be deleted in a later cleanup). One row of equal-width tabs (`grid-auto-flow: column`, works for 2 to 5 tabs), 56px tap targets, 0.75rem always-visible labels, a pill behind the active icon (not colour alone), iPhone safe-area padding, shown at 900px and below. `BottomNav.tsx` wraps each icon in `.tab-ico`. `Icon.tsx` got three new icons: `bookmark`, `sliders`, `help`; `lib/app-nav.ts` uses them for Saved, Settings and Help. `AppNav.tsx` no longer imports CSS (the desktop link style already lives in globals.css).

Rule: keep `APP_NAV` at 5 items or fewer.

Not run through `next build`; not seen on a device (the AI cannot run a browser).

Owner must do: open the app on the phone and check the bar.

Next: unchanged, chunk 19 or the lead engine (owner decision).
