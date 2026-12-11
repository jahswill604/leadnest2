# Design system: the complete current look, layout and copy

Implemented in `app/globals.css` (tokens and every shared class), `components/*` and `app/**/page.tsx`. Plain CSS with variables, no Tailwind or UI library. Mobile first (the owner uses an iPhone), automatic light and dark mode. Update this file whenever the look or copy changes. (Redesigned in commit `4a69666`; the earlier green and white design is gone.)

## 1. Design direction and why

Research used (2026 SaaS guidance plus the frontend-design skill): put the product in the first screen; one clear 8 to 12 word benefit headline; separate pages per topic instead of one long page; keep pricing and a sign-up button visible in the navigation; on mobile keep the primary call to action visible beside a clear menu button; use accordions for dense text; keep patterns consistent; be fast (self-hosted fonts, no images, almost no JavaScript); avoid the generic AI look (no all-caps eyebrow labels, no single accented headline word, no gradient washes, no identical card walls, no scattered animation).

- Subject: a lead alert tool for sellers in Port Harcourt. Mood: calm, trustworthy, local, practical.
- Signature element: the **lead preview** (real-looking lead cards in the hero, labelled as samples). Everything else stays quiet.
- Colour is deep river teal and ink, with warm orange used only to mark hot leads.

## 2. Tokens

| Token | Light | Dark | Use |
|---|---|---|---|
| `--paper` | `#f3f7f6` | `#0a1c1d` | page background |
| `--surface` | `#ffffff` | `#112a2b` | cards, lead cards, plans |
| `--ink` | `#0d2a2b` | `#e8f3f1` | text, rules, closing band |
| `--muted` | `#4d6667` | `#9bb8b5` | secondary text |
| `--line` | `#d3e0de` | `#234341` | borders and dividers |
| `--brand` | `#0f766e` | `#34c4b5` | primary buttons, step circles, links |
| `--brand-strong` | `#0b5a54` | `#5fe0d2` | button hover |
| `--brand-soft` | `#dff1ee` | `#123b3a` | hover tint |
| `--on-brand` | `#ffffff` | `#062321` | text on brand |
| `--hot` / `--hot-soft` | `#b83a0a` / `#ffe8dc` | `#ff9a62` / `#3a1f12` | hot lead badge |
| `--warm` / `--warm-soft` | `#8a5a00` / `#fcefc8` | `#f2c14e` / `#35290b` | warm lead badge |
| `--focus` | `#0f766e` | `#5fe0d2` | keyboard focus ring |
| `--radius` | `14px` | same | lead cards, card |

Never hard-code colours; use tokens.

## 3. Typography

- Display: **Bricolage Grotesque** (`--font-display`) for headings and the logo. Body: **DM Sans** (`--font-body`). Both through `next/font/google` in `app/layout.tsx`, fallback `system-ui`.
- Body 1.0625rem, line-height 1.6. `h1` `clamp(2.4rem, 7.5vw, 4rem)` weight 700, line-height 1.05; `h2` `clamp(1.7rem, 4.5vw, 2.5rem)`; `h3` 1.25rem. Letter-spacing -0.02em on headings. Reading width: `.measure` 62ch.
- Sentence case everywhere. No all-caps labels.

## 4. Layout rules

- `.container` max 1120px, 20px side padding, left aligned content. Sections: `.section` 72px vertical, `.section-tight` for the first block under a page title.
- Header: sticky, translucent paper background with blur, 64px tall. **Logo on the left, nav links directly after it on the left (left to right), actions pushed to the far right.** Active link is bold with a brand underline.
- Mobile (900px and below): links hide; signed-out visitors see `Get started` plus a 48px **menu button** (hamburger that becomes an X). It opens a **full-width panel under the header**, links stacked and left aligned, then `Log in` and `Create free account` buttons. It closes on tap, on page change and on Escape (`components/MobileMenu.tsx`).
- **Signed-in people** see only `Dashboard` and the Clerk profile button (Sign out is inside it). No menu toggle, no extra links.
- Footer: logo and one line, then Product and Company link columns; stacks to two columns on phones.

## 5. Components and classes

`Logo` (SVG nest mark plus name), `Navbar`, `NavLinks` (client, sets `aria-current`), `MobileMenu` (client), `AppHeader` (signed-in pages), `Footer`, `SiteShell` (Navbar + main + Footer), `PageHero` (title and optional text), `CtaBand` (dark closing band), `LeadPreview` (3 sample lead cards), `LeadRules` (what we keep and leave out).

Shared classes: `.btn`, `.btn-lg`, `.btn-outline`, `.btn-light`, `.btn-row`, `.badge-hot`, `.badge-warm`, `.lead`, `.facts`/`.fact` (top-ruled facts, not cards), `.steps`/`.step` (numbered because it is a real sequence), `.split` with `.rule-list` (ticks and crosses), `.niche-grid`/`.niche`, `.plans`/`.plan`/`.plan-featured`, `.faq` (details accordion with + and minus), `.cta-band`, `.card`, `.prose`, `.muted`, `.measure`, `.hide-sm`.

Cards are used only where an item is a self-contained object (lead, niche tile, plan, contact). Other sections use rules and spacing.

## 6. Pages

| Route | Content |
|---|---|
| `/` | Hero (headline 'Be the first to reply to new Port Harcourt buyers', sub text, `Create free account` and `See how it works`, 'Free while we are in beta. No card needed.', lead preview), three facts (Port Harcourt, Last 14 days, Checked every day), three-step list, 'Only leads you can act on' (LeadRules), closing band |
| `/how-it-works` | Page hero, three detailed steps, 'What counts as a lead', closing band |
| `/niches` | 9 niche tiles from `lib/site.ts`, note that daily volume depends on sources, closing band |
| `/pricing` | Starter (Free) and Pro (Coming soon) plans. **Placeholder pricing.** |
| `/faq` | 7 accordion questions from `lib/site.ts` |
| `/about` | Short story and what we do not do |
| `/contact` | Email from `lib/site.ts` if set, otherwise 'Contact details are coming soon.', data removal line |
| `/privacy`, `/terms` | Draft legal text in `.prose`; needs a lawyer's review |
| `/sign-in`, `/sign-up` | Clerk components centred on the page |
| `/dashboard`, `/onboarding` | `AppHeader` plus placeholder content |

Navigation links, niches, steps and FAQ text live in `lib/site.ts`; edit copy there.

## 7. Accessibility and quality floor

Visible focus rings, 48px touch targets, `aria-label` and `aria-expanded` on the menu button, `aria-current` on the active link, decorative SVG `aria-hidden`, dark mode through `prefers-color-scheme`, `prefers-reduced-motion` respected, no animation beyond hover colour, no layout shift from fonts.

## 8. Rules for new UI

Reuse tokens and classes; add new shared classes to `app/globals.css` and list them here. Keep copy short, sentence case, active voice, and name actions consistently. Dashboard direction: `AppHeader`, feed of lead cards (reuse `.lead`), filters above, lead detail with status buttons. Onboarding direction: one question per screen, large tappable option chips, 'Step 2 of 4', Back and Continue.
