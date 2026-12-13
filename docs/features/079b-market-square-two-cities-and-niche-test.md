# 079b: two-city rule for Market Square, and the niche test searches (13 December 2026)

## Code
- `lib/engine/check-intent.ts`: a Market Square request that names two or more cities is now settled like any other source. The AI that checks the intent also picks the city. The city written on the page stays one of the choices. If the AI cannot choose, the request goes to Unclear under the page's city. Nothing is dropped.
- `lib/engine/held.ts` was read and left unchanged: it already files a request under the city on the page.
- `lib/engine/bonus.test.ts`: the old expected numbers were for a 35% website share; the code has used 50% since 070c. Test updated, no behaviour change.
- `npm test` equivalent (`tsx --test lib/engine/*.test.ts`): 130 of 130 pass. Not yet seen working on a live post.

## Niche test (database only)
- 12 trial searches added to `sources` with `origin = 'niche-test'`, `niche = 'Niche test'`, each "ask phrase" "Port Harcourt": lesson teacher, tutor, makeup artist, barber, dentist, solar installer, furniture, laundry, travel agent, gym, web developer, puppy.
- They had not run when this was written: X had 0 credits left for the day.
- A trial that saves a clear Port Harcourt lead becomes a winner. One that saves none in 3 tries is retired. `sources.leads_found` counts only those leads, so also read the live log.
- To remove them: `delete from sources where origin = 'niche-test';`
