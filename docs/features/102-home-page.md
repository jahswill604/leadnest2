# Feature 102: new Home page

Branch `102-home-page`. No database change. Files: `app/page.tsx`, `app/home-101.css`.

Order (Handoff 97 section 7): hero (label "Leads for Port Harcourt", headline "Find people who are ready to buy, right now", No card needed note), key facts strip, one example lead marked "Example lead", How it works (3 steps from `STEPS`), Plans (Free and Pro cards, same markup as Pricing; Pro says "Coming soon", NO price), Questions (3 home answers, link to /faq), closing call to action (`CtaBand`).

Removed from Home: niche grid, score card, lead rules, sources and area chips. They are not deleted from the code base; check that /niches and /how-it-works cover them (not verified).

Example lead: invented on purpose, labelled as an example, no name, handle or phone number (repo rule). Wording is fixed text in `app/page.tsx`.

NOT done: header with only the logo and Sign in (it is shared by all public pages; ask the owner first). NOT run: `tsc --noEmit`, `npm test`, Vercel build, phone check.
Undo: do not merge the pull request, or promote the deployment of the commit before it.
