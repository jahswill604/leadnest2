# 018 Chunk 23: Market Square check and the contact rule
Date 2026-12-11. No code changed. Findings and one owner decision.

## Owner decision: contact rule (replaces lead rule 3 wording)
- **Social media sources:** the poster's profile link is enough contact. Put it in the lead's `contact` field.
- **Public pages (normal websites):** a WhatsApp contact written by the poster is required before the lead is listed. No WhatsApp contact means reject. Never look up or borrow a contact from elsewhere.
- For Market Square: requests marked "From X" count as social media, so the poster's X profile (`https://x.com/<handle>`, taken from the original post link) is the contact. A request posted directly on Market Square with no social origin counts as a public page and needs a WhatsApp contact.

## What was checked (2026-12-11, with Firecrawl)
- **robots.txt:** `User-agent: *`, blocks only `/admin`, `/square-control` and `/api/admin/`, allows everything else, lists `https://marketsquare.africa/sitemap.xml`. Reading public request pages is allowed.
- **Terms of Use** (effective 25 Oct 2026): says some requests are organised from public sources and link back to the original platform. Prohibits fraud, harassment, unsolicited bulk messaging, "scraping that disrupts the service" and bypassing access controls or anti-bot protections. It does not explicitly allow or forbid automated reading. Removal requests go to support@shopeen.com (the service is a Shopeen product). Conclusion: a gentle once-a-day read of public pages fits. Rules for the scanner: no stealth or evasion proxies, a pause between requests, fetch only new pages, stop and report on any block. Optional: the owner may email support@shopeen.com as a courtesy.
- **Site shape:** about 953 recent requests, 32 cities, about 34 new requests a day nationwide. The home page lists only the 12 newest with "Show more". Almost all are "From X" and link to the original post. The city filter is in the browser only: `?city=Port%20Harcourt` does NOT filter the page, so the scanner cannot ask for Port Harcourt directly.
- **Request page** `https://marketsquare.africa/requests/x-<tweetId>/<slug>` shows: category, city, a short title (Market Square's own summary, not the original tweet text), LOCATION, POSTED (ISO UTC time), BUDGET (only when stated), and a link "View original post on X" (`x.com/<handle>/status/<id>`). It shows no phone number or email. Search confirmed Port Harcourt requests exist (a live-in cook, a one-bedroom near Rumuomoi), so volume is real but small.
- Job posts appear as category "Opportunity, HR & recruitment"; lead rule 5 rejects job posts.

## Plan for chunk 24
Read `sitemap.xml` (138 KB, not yet opened to see whether it has `lastmod`), compare with the `source_url` values already stored, fetch only the new request pages (about 34 a day nationwide), keep those whose LOCATION is Port Harcourt, and drop anything older than 28 days. Slugs are cut at about 70 characters, so the city must be read from the page, not guessed from the URL.

Owner must do: nothing yet. `FIRECRAWL_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` go into Vercel before chunk 26 and 27 (never in chat).

Next: chunk 24 (parse and filter).
