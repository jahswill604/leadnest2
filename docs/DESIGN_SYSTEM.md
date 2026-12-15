# Design system v3 (current)

Implemented in `app/globals.css` (tokens and shared classes), `components/*`, `app/**/page.tsx`. Plain CSS, no Tailwind. Mobile first. **Light only.** Generated with the UI UX Pro Max skill (Minimalism and Swiss, B2B SaaS). Supersedes the teal design of `4a69666`.

## Direction
Professional lead generation SaaS: navy hero, one blue brand colour (feature 097; orange was removed). No dummy leads: the hero shows the real pipeline (scan, verify, score, alert) and the real 0 to 100 scoring rules. Never add invented stats or sample leads.

## Tokens
`--paper #f6f8fc`, `--surface #fff`, `--ink #0f172a`, `--navy #0a1736`, `--navy-2 #10224a`, `--muted #475569`, `--line #e2e8f0`, `--brand #2563eb`, `--brand-strong #1d4ed8`, `--brand-soft #eaf1ff`, `--btn-bg` (blue, text `--btn-fg` white), `--hot-bg/--hot-fg` (solid blue, white), `--warm-soft/--warm` (soft blue), `--cold-soft/--cold` (grey), status colours `--danger`, `--caution`, `--ok`. ALL colours are defined in `app/tokens.css` (three layers: raw `--p-*`, meaning, component `--btn-*`). Use meaning or component names in CSS, never raw hex, `--radius 14px`, `--radius-lg 20px`.

Font: Plus Jakarta Sans via `next/font/google` (`--font-sans`). Sentence case. Body 1.0625rem.

## Rules
- Primary `.btn` is blue (`--btn-bg`). `.btn-outline` secondary. `.btn-ghost-light` on navy.
- **Any "Create account" button must go through `AuthCta` (or `Show`)** so signed-in users see "Go to your dashboard".
- Header: logo, links left, actions right. Signed-in: Dashboard button and Clerk profile only, no menu toggle. Mobile signed-out: Get started and hamburger panel.
- Touch targets 48px, visible focus rings, reduced motion respected, icons are decorative SVGs (`Icon`), no emoji.

## Components
`Logo` (light prop), `Navbar`, `NavLinks`, `MobileMenu`, `AppHeader`, `Footer` (navy), `SiteShell`, `PageHero` (navy banner), `CtaBand`, `AuthCta`, `Engine` (hero panel), `Icon`, `LeadRules`, `AuthShell` (sign-in/up split layout).

## Shared classes
`.hero`, `.engine`, `.pipe`, `.scale`, `.metrics`, `.section`, `.section-head.center`, `.how-grid`, `.niche-grid`, `.score-grid`, `.rule-card`, `.source`, `.chips`, `.plans`, `.faq`, `.cta-band`, `.card`, `.panel`, `.empty`, `.checklist`, `.auth`.

## Pages
`/` hero, key facts, 3 steps, niches, score breakdown, kept and left-out, sources and neighborhoods, closing band. `/how-it-works`, `/niches`, `/pricing`, `/faq`, `/about`, `/contact`, `/privacy`, `/terms`, `/sign-in`, `/sign-up`, `/dashboard` and `/onboarding` (placeholders). Copy and data lists live in `lib/site.ts`.

## Mobile layer (feature 004)
Sticky bottom CTA (`.sticky-cta`, in `SiteShell`) and signed-in tab bar (`BottomNav`) under 700px; full-screen menu sheet; swipeable `.how-grid`; 2-column `.niche-grid--home`; safe-area padding. Never use `backdrop-filter` on the mobile header (it traps the fixed menu). Never use `padding` shorthand on classes that share an element with `.container`.

**Typography rule (005):** phones use 16px body, h1 1.9rem, h2 1.5rem, 20px gutters, left-aligned reading text. Do not add centred paragraphs or text closer than 16px to the edge.
