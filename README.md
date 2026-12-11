# LeadNest 2

Next.js (App Router, TypeScript) app that finds fresh Port Harcourt leads and alerts users when one matches their niche.

**Continuing this project? Read [HANDOFF.md](./HANDOFF.md) first**, then the documents in [`docs/`](./docs): project history, design system, build plan and workflow.

## Run it

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. Needs Node 20.9 or newer.

## Structure

- `app/` pages, layout and global styles (design tokens live in `app/globals.css`)
- `components/` navbar, footer, app header and shared page shell
- `lib/` site settings and Supabase clients
- `supabase/migrations/` database schema
- `middleware.ts` Clerk route protection
- `docs/` handoff documentation (history, design, plan, workflow)
- `HANDOFF.md` project status and next steps
- `index.html` the original static landing page
