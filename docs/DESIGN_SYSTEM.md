# Design system: the complete look, layout and behaviour

Everything here is implemented in `app/globals.css` (design tokens and all shared classes), `components/*` and `app/**/page.tsx`. There is no Tailwind and no UI library. Plain CSS with CSS variables, mobile-first thinking (the owner uses an iPhone), automatic light and dark mode. When you add UI, reuse these tokens and classes. If you change the design, update this file in the same commit.

## 1. Visual identity

- Product name: **LeadNest**. Tone: simple, trustworthy, green and white, calm. Plain words, short sentences.
- Original inspiration: the owner's first static page (`index.html`): light green-white background, white cards with thin borders, green primary button.

## 2. Colour tokens (CSS variables on `:root`)

| Token | Light | Dark (`prefers-color-scheme: dark`) | Use |
|---|---|---|---|
| `--bg` | `#f6f7f4` | `#0f1714` | page background |
| `--surface` | `#ffffff` | `#17221d` | cards, chips, outline hover |
| `--text` | `#17261f` | `#eaf1ec` | main text |
| `--muted` | `#5c6b62` | `#9fb0a6` | secondary text, nav links |
| `--border` | `#dfe5dd` | `#2a3a32` | borders, dividers |
| `--brand` | `#1f6b48` | `#3fa876` | primary buttons, step circles, check marks |
| `--brand-dark` | `#17543a` | `#2f8a5e` | primary button hover |
| `--danger` | `#b3261e` | `#f2877f` | errors (defined, not used yet) |
| `--radius` | `12px` | same | card radius |
| `--max-width` | `1080px` | same | content width |

Never hard-code colours in components; use the variables. Buttons use `#fff` text on `--brand`.

## 3. Typography

- Font stack: `system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`. No web fonts (fast on phones).
- Body line-height 1.6. `-webkit-text-size-adjust: 100%`.
- `h1`: `clamp(2rem, 6vw, 3.2rem)`, line-height 1.15. `h2`: `clamp(1.4rem, 4vw, 2rem)`, line-height 1.25. `h3`: `1.1rem`, margin-bottom 6px.
- Hero lead text: `1.15rem`, max width 640px, `.muted` colour.
- Page-level app headings (dashboard, onboarding) use inline `font-size: 1.6rem`.

## 4. Global rules

- `* { box-sizing: border-box; margin: 0; padding: 0 }`.
- `html { scroll-behavior: smooth; scroll-padding-top: 72px }` so in-page anchors (#how, #niches, #pricing, #faq, #contact) are not hidden under the sticky header.
- Links inherit text colour. Touch targets are at least 44px tall (buttons and the menu button).
- Viewport: `width=device-width, initial-scale=1` (set in `app/layout.tsx`).

## 5. Shared classes

| Class | Look |
|---|---|
| `.container` | width 100%, max 1080px, centred, horizontal padding 16px |
| `.card` | surface background, 1px border, 12px radius, 20px padding |
| `.btn` | inline-flex, centred, min-height 44px, padding 0 20px, radius 8px, brand background, white bold text (700), no underline; hover brand-dark |
| `.btn-outline` | transparent background, text colour, 1px border; hover surface background |
| `.muted` | muted colour |
| `.hide-sm` | hidden at 760px and below |
| `.btn-row` | flex, gap 12px, wraps |
| `.grid` | CSS grid, `repeat(auto-fit, minmax(240px, 1fr))`, gap 16px, margin-top 16px |
| `.chips` / `.chip` | wrapping flex of pill labels: padding 8px 14px, 1px border, 999px radius, surface background, weight 600 |
| `.step-num` | 36px brand circle with white bold number |
| `.price` | 1.6rem, weight 800 |
| `.plain-list` | no bullets, muted text, each item prefixed with a brand-coloured check mark |
| `.faq` | `<details>` items with bottom border, bold clickable summary, muted answer |
| `.prose` | text pages, max width 760px, padding 48px 16px, h2 margin 28px 0 8px |
| `.section` | padding 48px 16px |
| `.hero` | padding 64px 16px 40px |

## 6. Layout components

### Header (`components/Navbar.tsx`, public pages)
- Sticky at the top (`position: sticky; top: 0; z-index: 20`), background `--bg`, 1px bottom border, min height 60px.
- Left: logo text `LeadNest` (weight 800, 1.2rem, links to `/`).
- Centre (desktop, above 760px): links How it works, Niches, Pricing, FAQ, Contact (`/#how`, `/#niches`, `/#pricing`, `/#faq`, `/#contact`), muted colour, weight 600.
- Right: signed-out = `Log in` (outline button, hidden on phones) and `Get started` (primary); signed-in = `Dashboard` (primary) and Clerk `UserButton`.
- Phone (760px and below): centre links hide; a **hamburger icon** (inline SVG, three horizontal lines, in a bordered 44px-tall button, `aria-label='Open menu'`) opens a dropdown card (absolute, right aligned, min width 200px) with the same links plus Log in when signed out. It is a native `<details>` element (no JavaScript). Known limitation: it does not close after tapping a link.

### Footer (`components/Footer.tsx`)
- Top border, margin-top 48px, padding-top 32px. Grid `repeat(auto-fit, minmax(180px, 1fr))`, gap 24px.
- Column 1: logo plus line 'Fresh Port Harcourt leads, sent to you when they match your niche.'
- Column 2 **Product**: How it works, Niches, Pricing, FAQ. Column 3 **Company**: About, Contact, Privacy, Terms.
- Bottom row: `© <year> LeadNest. All rights reserved.` muted, 0.9rem.

### `components/SiteShell.tsx`
Wraps public pages: `Navbar`, then `<main>{children}</main>`, then `Footer`. Used by home, About, Privacy, Terms.

### `components/AppHeader.tsx` (signed-in pages)
Same sticky header style as the public one, but only the logo on the left and Clerk `UserButton` on the right. Sign out lives inside the profile button menu (single place, do not add a second sign-out control).

## 7. Pages and their exact structure

### Home (`app/page.tsx`)
Order of sections, all inside `SiteShell`:
1. **Hero** (`.container.hero`): h1 'Fresh Port Harcourt leads, sent to you when they match your niche'; lead text 'LeadNest finds people who recently posted that they want to buy, rent or hire, and alerts you while the lead is still fresh.'; buttons Get started (`/sign-up`, primary) and Log in (`/sign-in`, outline).
2. **How it works** (`#how`): h2 plus 3 cards, each with a numbered brand circle: 1 Tell us your niche; 2 We check public listings daily (every 24 hours); 3 Get alerted and follow up.
3. **Every niche, one city** (`#niches`): chips: Real estate, Cars, Phones and electronics, Fashion, Home services, Events, Jobs and hiring, Business services, Food and catering, And more.
4. **Why LeadNest**: 3 cards: Fresh only (older than 14 days hidden); Contact included (every lead shows a contact written in the post, never invented); Scored for you (HOT, WARM, COLD).
5. **Pricing** (`#pricing`): 'Free while we are in beta.' Two cards: Starter (Free; daily fresh leads for Port Harcourt, choose your niches, lead dashboard and saved leads; Get started button) and Pro (Coming soon; more cities and sources, more alert channels, connect your own social pages; disabled outline 'Coming soon'). **Placeholder pricing.**
6. **Questions** (`#faq`): 5 `<details>` items: where leads come from; how fresh; which cities; do you contact people for me (no); how is my data handled (links to Privacy idea).
7. **Contact** (`#contact`): one card. Shows the email from `lib/site.ts` when set, otherwise 'Contact details are coming soon.' Plus a line about requesting data removal.

### About, Privacy, Terms (`app/about`, `app/privacy`, `app/terms`)
`SiteShell` plus a `.prose` container with an h1 and short h2 sections. Privacy and Terms are drafts that must be lawyer-reviewed. Privacy mentions the Nigeria Data Protection Act, that lead contacts are shown only to signed-in users, that leads older than 14 days are hidden, and the right to request deletion.

### Sign-in and sign-up (`app/sign-in/[[...sign-in]]`, `app/sign-up/[[...sign-up]]`)
Full-height `<main>` with a centred grid holding Clerk's `<SignIn />` or `<SignUp />`. Redirect after sign-in: `/dashboard`; after sign-up: `/onboarding`.

### Dashboard and onboarding (placeholders)
`AppHeader` plus `.container` main with an h1 and one muted line. These will be replaced in Phases 4 and 6.

## 8. Responsive and accessibility rules

- One breakpoint so far: `max-width: 760px` (hide desktop nav links and `.hide-sm`, show hamburger).
- Grids use `auto-fit` so cards stack on phones without extra breakpoints.
- Every icon-only control needs an `aria-label`. Decorative SVG gets `aria-hidden`.
- Colour contrast follows the token pairs above. Dark mode is automatic through `prefers-color-scheme`.
- Do not use hover-only interactions (phone-first).

## 9. Rules for new UI

1. Reuse tokens and classes. Add new shared classes to `app/globals.css` and document them here.
2. Keep copy short and plain.
3. Dashboard design direction (to build in Phase 6): top `AppHeader`, then a feed of `.card` lead cards, newest first. Each card shows niche chip, temperature label (HOT, WARM, COLD), a short post excerpt, area, how fresh it is, score, and Save and Contact buttons. Filters sit above the feed (niche, freshness, score). Lead detail page shows the full post, poster, the contact, source link, and status buttons (Saved, Contacted, Won, Lost).
4. Onboarding design direction (Phase 4): one question per screen, big tappable option chips, a progress indicator ('Step 2 of 4'), Back and Continue buttons, saved to Supabase at each step.
