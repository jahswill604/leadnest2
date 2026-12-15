# LeadNest HANDOFF 97 (15 December 2026)

Follows Handoff 96. Feature 097: one-colour redesign, niche limits by plan, new onboarding, new settings, new home page.
Repo: `jahswill604/leadnest2`. Vercel project `leadnest2`. Live site: https://leadnest2-lk9j.vercel.app (use this address, private tab; old one-off build links never update).
Owner rules are unchanged (see `HANDOFF.md`, which still points to Handoff 95 and must be pointed to this file).

## 1. Status (end of this session, 15 December 2026, about 01:25 New York time)
The owner saw an interactive prototype in chat (not saved as a file; section 8 describes it so it can be recreated), asked for the build and said "Proceed".

DONE: chunk 1 of section 9 (colour tokens, orange removed).
- Branch `097-one-colour-tokens`, commit `5f17180`, pull request #3 (https://github.com/jahswill604/leadnest2/pull/3). Feature note: `docs/features/097-one-colour-tokens.md`.
- Checked: `tsc --noEmit` clean, `npm test` 248 of 248, every CSS variable resolves, Vercel preview READY (deployment `dpl_4ARai84kMffwJqmxrjDyeLFEQwGg`). Fetched the preview's stylesheet: it contains the new tokens and blue buttons.
- NOT merged. The live site https://leadnest2-lk9j.vercel.app is still the OLD orange look until pull request #3 is merged into `main`. The owner opened the live address, saw orange and thought the work was missing. It is not missing, it is just unmerged. I asked twice whether to merge and had no yes yet.
- NOT verified: how it looks on a phone (no screenshot of the blue version yet).

NEXT, in order:
1. Ask the owner for a clear "merge" (or "yes"). Do NOT merge without it. Then merge pull request #3, wait for the production build to be READY (Vercel `list_deployments`, target production), and ask the owner to open https://leadnest2-lk9j.vercel.app in a private tab and send screenshots of the home page, the feed and sign-up.
2. Owner decision pending: the logo still has an orange dot (`components/Logo.tsx`, circle `fill="#f97316"`). Keep it, make it blue, or make it white? Do not change it without an answer.
3. Then chunk 2 (lead card and feed). Each chunk: one branch, one pull request, tell the owner which address shows it.

Deviation from section 3: the existing token names `--brand-strong` (not `--brand-ink`) and `--hot-bg/--hot-fg` were used, and there is no dark-mode block because the site is light only on purpose. The old names `--cta`, `--cta-strong`, `--on-cta`, `--hot`, `--hot-soft` were removed.

Where to look at things (the owner keeps mixing these up):
- Live site (changes only after a merge into `main`): https://leadnest2-lk9j.vercel.app
- Preview of an unmerged branch: its own address, for chunk 1 https://leadnest2-git-097-one-e1c70f-jahswillomenazu-gmailcoms-projects.vercel.app (may ask for a Vercel sign-in; the signed-in feed may not load there, so check the home and sign-up pages).
- Old one-off build links never update. Always tell the owner which of these to open.

Undo for chunk 1 after a merge: in Vercel Deployments promote the deployment of commit 4112398 (the merge of pull request #2). Nothing in the database changes.

## 2. Owner decisions made this session
1. One brand colour only: BLUE. Orange is dropped everywhere (homepage orange buttons become blue). Reason: blue is already in the logo and dashboard, reads as trust, and two accent colours split the brand.
2. Urgency is shown by weight, not by a second colour: HOT = solid blue label with flame icon plus a blue left edge on the card; WARM = soft blue tint; COLD = grey.
3. Niche rule: every user follows a niche. Free users get exactly 1 niche. Paid (Pro) users can follow more than one. The owner's admin account sees all niches.
4. Onboarding must be one-way. After finishing, the user never returns to an "onboarding" screen. Everything onboarding asked is editable later in Settings.
5. Settings follows common best practice (see section 6).
6. Home page improved (see section 7).

## 3. Colour tokens (three layers, so a re-brand is one line)
Create `app/tokens.css`, loaded FIRST in `app/layout.tsx` (before `globals.css` and `public-v4.css`).
Layer 1, raw values: `--p-blue-50 #eef4ff`, `--p-blue-100 #dbe7ff`, `--p-blue-600 #2563eb`, `--p-blue-700 #1d4ed8`, `--p-blue-900 #0f2a6b`, `--p-slate-100 #e8edf5`, `--p-slate-700 #3b4a63`.
Layer 2, meaning: `--brand` (blue-600), `--brand-soft` (blue-50), `--brand-mid` (blue-100), `--brand-ink` (blue-700, for text on soft blue), `--brand-deep` (blue-900), `--cold-bg`, `--cold-fg`.
Layer 3, components: `--btn-bg: var(--brand)`, `--btn-fg: #fff`.
Rules: components and CSS files use only layers 2 and 3, never raw hex. Dark mode only changes layer 2 values (soft `#16295c`, mid `#1e3a8a`, ink `#bfdbfe`, cold-bg `#334155`, cold-fg `#cbd5e1`). Error text may use a red token, success a green token; those are status colours, not brand colours.
Then replace hard-coded colours in `app/public-v4.css`, `components/feed-v2.css`, `components/lead-card.css`, and `app/globals.css` with these names. Theme colour in `layout.tsx` stays #e4edff (or use brand-soft).

## 4. Plans and the niche rule (IMPORTANT: enforce on the server)
- Free: 1 niche. Pro: any number of niches. Admin (owner account): all niches, no limit.
- The limit MUST be enforced in the API or database, not only hidden in the UI. A free user must not be able to save a second niche by calling the endpoint directly. Admin is decided by a server-side check (for example the owner's user id or a role flag), never by a value the client sends.
- The feed must only return leads in the user's niches.
- Free user taps a locked niche in Settings: show an inline panel "Free includes 1 niche" with two buttons: "Switch to <niche>" (replaces the current niche) and "See Pro".
- Cannot remove the last niche (keep at least 1).
- Open items for the owner: Pro price, billing provider (Paystack or Flutterwave are the usual Nigeria options; owner to choose), whether Pro has a niche cap, trial or not. Until decided, the home page shows "Price: set before launch". Do not invent a price.

## 5. Onboarding (3 steps, one question each)
Progress bar at top ("Step n of 3"). Back button on steps 2 and 3. No skip needed because each step has a sensible default.
1. "What do you sell?" Single-select niche cards (icon, name, one-line description). Note under it: "Free accounts follow 1 niche. You can upgrade later to follow more."
2. "Where are your customers?" City is Port Harcourt for now. Area chips (Woji, Agip, Abuloma, Port Harcourt); none selected means the whole city.
3. "How should we alert you?" Hot only / All leads / Off, with a one-line description each. Button: "Show my leads".
After finish: land on the feed with a one-time info card "You are all set. Change your niche or alerts any time in Settings." Mark onboarding complete in the user record; after that, never route the user back to onboarding. If the flag is false and the user opens the app, resume at the first incomplete step.
Admin account skips the niche step limit (selects all).

## 6. Settings (grouped, save immediately, no Save button)
Order: Account (email, plan badge) / Your niche(s) / Location (city, area chips) / Alerts (3 chips) / Plan (Free shows "Upgrade to Pro"; admin shows an Admin group instead) / Support and legal (Help, Privacy, Terms) / Sign out / Delete account (last, plain red text, needs a confirm dialog).
Behaviour: each change saves instantly and shows a small toast "Saved". Destructive actions last and visually quiet. Tap targets at least 44px. Labels on the left, values on the right.

## 7. Home page
Sections in order: hero (label "Leads for Port Harcourt", headline "Find people who are ready to buy, right now", one sentence, one button "Get started free", note "No card needed") / one example lead card marked "Example lead" / How it works (3 steps: pick niche, we scan public posts, you reach out first) / Plans (Free and Pro cards) / Questions (where leads come from, change niche later, need a card) / closing call to action. Header has only the logo and "Sign in". One button style everywhere (blue). No text that promises things the product does not do. Keep the existing wording of Privacy and Terms untouched.

## 8. Feed and card design (approved direction, still pending owner OK)
- Top of feed: a slim "digest" strip, "N hot leads waiting, newest X min ago" with a "Review" button that filters to Hot. It replaces the big hero block.
- Search box, then segmented control All / Hot / Warm / Cold with counts. Category and area filtering lives in Settings for single-niche users; if a user has more than one niche, add a filter button for niche.
- Card: icon tile, category, time and source, status label on the right. Body text 16px. Tags for area and poster. Action row at the bottom for thumb reach: wide primary button "Contact @name" (marks the lead as Contacted, opens the profile), square buttons for "show post", bookmark, and a menu with "Not relevant, hide this lead". Hiding shows a toast with Undo. Contacted cards dim slightly.
- Pages of 4 with a "Show N more" button. Loading skeletons on first load. Empty states for no matches and no saved leads.
- Bottom tabs, 4 only: Leads, Saved, Settings, Help.
- Swipe gestures were left out on purpose (every gesture needs a visible button anyway).

## 9. Build order (one small chunk per turn, owner approves each)
1. `app/tokens.css` plus replace colours in the four CSS files (including removing all orange). Check the home page and feed visually.
2. Lead card and feed (`components/LeadCard.tsx`, `lead-card.css`, `feed-v2.css`): digest strip, new card layout, contacted state, hide with undo. Needs a way to store contacted and hidden per user (check what exists for saved leads and copy that pattern).
3. Plans and niches: database field for plan and niches, server-side limit, admin check.
4. Onboarding: 3 steps, completion flag, redirect rules.
5. Settings page.
6. Home page.
7. Then the Handoff 96 and 95 open items below.

## 10. Verification rules
After each chunk: run `npm test` and `tsc --noEmit`, confirm the Vercel preview build is READY, and test on a phone at https://leadnest2-lk9j.vercel.app in a private tab. Do not claim something looks right without a screenshot from the owner. Chunk 1 ran `tsc` and `npm test` (both pass). Run them again after every chunk.

## 11. Still open from earlier handoffs (not touched)
Owner: phone test (Handoff 95 section 8), Clerk Production instance and live keys (needs an owned domain, not `vercel.app`), roll the Clerk secret key that is in the public repo, real contact email, decide scan timing (24 or 72 hours), lawyer review of Privacy and Terms.
Agent: fix what the phone test finds, put the contact email in `lib/site.ts`, alerts, small items, point `HANDOFF.md` to this file.
Undo for the Handoff 96 change, if ever needed: promote the deployment of commit f7f823e in Vercel. See section 1 for chunk 1.
