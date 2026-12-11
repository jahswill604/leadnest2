# Project history: how LeadNest started and everything that happened

This is the full story so another AI agent understands the concept, the decisions and the mistakes. Dates are 2026-12-10 to 2026-12-11 unless stated. Append new events to the bottom after every feature.

## 1. The concept

Small sellers and agents in Port Harcourt lose customers because good leads go cold quickly. Someone posts that they need a flat, a car, a phone or a service, and by the time a seller sees it, others have already called. LeadNest watches public posts, keeps only fresh leads that show a real way to contact the poster, scores how hot each lead is, and notifies the right users based on the niche they chose.

The owner's words, summarised: the website should notify people based on their lead niche; for now leads come from Market Square Africa, only leads posted within the last 2 weeks, only Port Harcourt, all niches; build the home page (with all nav pages), authentication, and dashboard pages; use Supabase as the database; later add a button that connects the user's social pages so the app can use them too.

## 2. How the project started

1. The owner asked Claude to search his GitHub for a repo called `leadnest2`. It exists (`jahswill604/leadnest2`, description: Lead generation website). It held one file, `index.html` (about 3 KB): a green and white static landing page named LeadNest with a headline, three cards (Collect, Organise, Follow up) and an early-access form (name, email). The form script had an empty `FORM_ENDPOINT`, so it saved nothing. That page was previewed to the owner.
2. The owner asked to start a Next.js project and push it to GitHub. The first attempt to create a new repo failed with `403 Resource not accessible by integration` because the GitHub connection was read-only. The owner chose to put the Next.js project inside `leadnest2`. Pushes failed again until the owner changed the GitHub connection permissions; the next attempt succeeded (commit `e271073`, Next.js App Router starter, TypeScript). The original `index.html` was left untouched in the repo.
3. The owner asked what the interface should look like and whether the site should generate its own leads. Advice given: do not build a general lead generator first; start with one niche and one lead source; lead quality beats volume; prefer public posts and self-submitted requests; scraping private or personal data has legal risk (Nigeria Data Protection Act). Suggested interface: sign-up with niche, location, budget and alert channel; a lead feed of cards (what they need, where, how fresh, Contact button); lead detail with status; alert settings. The owner then narrowed the scope to Market Square Africa as the only source.
4. The owner uploaded `Master_lead_improved__generate-leads_.skill`, his own lead-generation skill (rules in `docs/BUILD_PLAN.md` section 7). The app's daily job must apply those rules.
5. The owner asked for a one-click button to connect social pages so the app could also search private pages. The AI explained that this is not possible: a connect button only gives access to what the user owns or manages, platforms do not allow reading other people's private groups, scraping with a logged-in session gets accounts banned, and the owner's own skill says public posts only. Agreed alternative: read public pages, plus the user's own connected pages (their comments, DMs and mentions become leads) through a third-party connector (Ayrshare or Nango, choice still open).
6. The AI split everything into a **34-chunk plan in 9 phases** (see `docs/BUILD_PLAN.md`). The owner approved and said: start, and always push to GitHub immediately after each feature.

## 3. Build log (what was built, in order)

| Commit | What |
|---|---|
| `e271073` | Next.js App Router starter pushed to `leadnest2` |
| `1f47ebc` | Chunk 1: global design tokens, layout metadata and viewport, `.env.example`, README |
| `ac5da3a` | Chunk 2: Clerk (`@clerk/nextjs` v6 at the time), `ClerkProvider`, `middleware.ts` protecting `/dashboard` and `/onboarding` |
| `63c6f06` | Clerk app created through the Clerk connector; publishable key and redirect URLs committed in `.env.production` |
| `39376c2` | Chunk 3: Supabase project `leadnest` created through the Supabase connector (free plan, cost 0, London region); schema migration applied; `lib/supabase/{server,client,admin}.ts`; Supabase public settings in `.env.production` |
| `dac7f63` | Owner-requested temporary commit of the Clerk secret key into `.env.production` (see problems) |
| `5962e75` | Get started and Log in buttons wired to Clerk sign-up and sign-in pages; placeholder `/dashboard` and `/onboarding` |
| `7859637` | Phase 2: navbar, footer, `SiteShell`, home sections, About, Privacy, Terms, full CSS |
| `a386858` | Clerk Core 3 upgrade (`@clerk/nextjs` ^7, `Show` component), Next ^15.5, Node >= 20.9, first `HANDOFF.md` |
| `f0ed9c0` | `AppHeader` for signed-in pages |
| `e6b7b83` | Hamburger icon for the mobile menu; single sign-out via the profile button |
| (this commit) | Detailed handoff documentation |

## 4. Problems met and how they were solved (lessons)

1. **GitHub connector was read-only** (403 on create repo, create tree, create file). Cause: connection permissions. Fix: the owner re-granted write access to repository contents. Lesson: when a write fails with 403 Resource not accessible by integration, tell the owner exactly how to change connection permissions and offer a download zip as a fallback.
2. **Vercel build failed: Missing publishableKey** (first deployment, commit `ac5da3a`). Cause: no Clerk keys in Vercel. Fix: created the Clerk app via connector and committed the public publishable key in `.env.production`, which Next.js reads at build time. A redeploy of the old failed deployment kept failing because it rebuilt the old commit; the owner had to build the newest commit. Lesson: check the commit hash in the Vercel log's Cloning line.
3. **Site showed 500 MIDDLEWARE_INVOCATION_FAILED.** Cause: Clerk middleware needs `CLERK_SECRET_KEY` at request time, and it was not set in Vercel. The AI first told the owner to add it in Vercel and not to commit it. The owner pasted the key and insisted on pushing it, saying he would delete it later. The AI complied (his own dev key, his own repo, reversible) and warned that git history keeps it and that the key should be rolled. Lesson: respect the owner's informed choice, warn once, and record the risk in the handoff. Note: `.env.production` is only dependable at build time; for runtime secrets use Vercel environment variables.
4. **Clerk blocked sign-up: outdated SDK (Core 2).** Cause: `@clerk/nextjs` v6. Fix: upgraded to Core 3 following https://clerk.com/docs/guides/development/upgrading/upgrade-guides/core-3 (`@clerk/nextjs` ^7, `Show` instead of `SignedIn`/`SignedOut`/`Protect`, Next >= 15.2.8, Node >= 20.9). The AI could not run the CLI or a local build, so the upgrade was done by hand.
5. **Get started button did nothing.** Cause: it was a placeholder `href="#"` and no sign-up page existed. Fix: added Clerk `SignUp` and `SignIn` catch-all pages and linked the buttons.
6. **No sign-out after login.** The onboarding page had no header. Fix: `AppHeader`. Then the owner saw duplicates (a separate Sign out button plus the profile menu's own Sign out) and a text Menu button instead of a hamburger. Fix: single sign-out via `UserButton`, SVG hamburger icon. Lesson: do not duplicate controls Clerk already provides.
7. **The fetch tool could not open the live site** (robots.txt unreachable while the site returned 500). Lesson: ask the owner for a screenshot or the exact error text and the Vercel log by request ID.

## 5. Owner preferences learned (also stored in the AI's memory)

- Always push finished work to GitHub immediately.
- After every feature, update the handoff so another AI can continue, in great detail, including the whole design and the process.
- When teaching he wants lessons via a course-builder skill with every detail and best practice explained (this applies to teaching requests, not to normal building).
- Phone-only, dictates, wants short clear steps and explicit statements of what only he can do.

## 6. Events to append next

Add a row to the build log and a short narrative paragraph here after each new feature.
