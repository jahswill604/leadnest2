# 097 One-colour tokens (chunk 1 of the 097 redesign)

Owner decision: one brand colour, blue. Orange is gone from the customer pages and the admin pages.

## What changed
- New `app/tokens.css`, loaded FIRST in `app/layout.tsx`. Three layers: raw `--p-*` values, meaning (`--brand`, `--hot-bg`, `--danger`, `--caution` ...), component (`--btn-bg`, `--btn-bg-hover`, `--btn-fg`, `--btn-edge`). The colour block in `:root` of `globals.css` moved there. Light only, as before (no dark mode block yet).
- Buttons are blue. The pressed-button edge in `public-v4.css` is `--btn-edge` (dark blue), not the old orange edge.
- Lead temperature: HOT = solid blue with white text, WARM = soft blue, COLD = grey (`--hot-bg/--hot-fg`, `--warm-soft/--warm`, `--cold-soft/--cold`). Used in `globals.css`, `lead-feed.css`, `lead-card.css`, `admin.css`.
- Removed variables: `--cta`, `--cta-strong`, `--on-cta`, `--hot`, `--hot-soft`. Errors now use `--danger`; admin "paused" and "check" states use `--caution` (amber, status colour only).
- `docs/DESIGN_SYSTEM.md` updated.

## Not changed on purpose
- `components/Logo.tsx` still has the orange dot (`#f97316`). It is the logo mark, so changing it is the owner's call.
- No text, logic or layout changed. The flame icon on hot labels and the new card layout are chunk 2.

## Checked
`tsc --noEmit` clean. `npm test` 248 of 248 pass. Every `var(--x)` in the CSS resolves (only `--font-sans`, from next/font). Not checked: how it looks on a phone (needs the owner's screenshots), the Vercel preview build.
