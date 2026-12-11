# LeadNest 2

Next.js (App Router, TypeScript) app that finds fresh Port Harcourt leads and alerts users when one matches their niche.

## Run it

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000

## Structure

- `app/` pages, layout and global styles (design tokens live in `app/globals.css`)
- `.env.example` every environment variable the app will need
- `index.html` the original static landing page

## Build plan

1. Foundation (this step), Clerk, Supabase
2. Public website
3. Auth pages
4. Onboarding
5. Database
6. Dashboard
7. Lead engine (daily Firecrawl job)
8. Social connect and alerts
9. Test and deploy
