# LeadNest 2

Next.js (App Router, TypeScript) app that finds fresh Port Harcourt leads and alerts users when one matches their niche.

**Continuing this project? Read [HANDOFF.md](./HANDOFF.md) first.** It lists what is done, what is next, and how the owner likes to work.

## Run it

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. Needs Node 20.9 or newer.

## Structure

- `app/` pages, layout and global styles (design tokens live in `app/globals.css`)
- `components/` navbar, footer and shared page shell
- `lib/` site settings and Supabase clients
- `supabase/migrations/` database schema
- `middleware.ts` Clerk route protection
- `HANDOFF.md` project status and next steps
- `index.html` the original static landing page
