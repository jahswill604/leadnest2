# Feature 104: admin redesign and one Sign out

Owner asks (15 December 2026, by voice): (1) make the admin as beautiful and easy to move around as the user side, same palette; (2) he could not log out of the admin; (3) there were two sign outs, keep only one.

## Built
- Admin redesign (merged in #16): navy sidebar on wide screens; on phones a top bar, a bottom tab bar (Engine, Leads, Users, Activity, More) and a More sheet; number tiles on the Engine page; token colours only (no orange, no amber).
- One Sign out (branch `104-admin-redesign`, NOT merged): kept in Settings only for the user app, plus one in the admin (sidebar and More sheet). Profile buttons removed from the signed-in header and the public navbar.

## Files
`app/admin/admin-nav.tsx`, `admin-account.css`, `layout.tsx`, `page.tsx`, `control-panel.tsx`, `admin.css`; `components/SignOut.tsx` (new), `components/AppHeader.tsx`, `components/Navbar.tsx`.

## Checked
`tsc --noEmit` passes. Not run: the Vercel build, a browser or phone test.

## Owner to check
Sign out from Settings and from the admin, then sign back in. No profile button should remain in the header.

## Undo
Do not merge the branch, or promote the deployment of commit `c29f822` in Vercel. No database change.
