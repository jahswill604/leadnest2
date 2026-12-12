# 051 Market Square 404 fix
2026-12-12
What was made: a Firecrawl HTTP 404 no longer marks a Market Square page as deleted.
Cause (checked in the database): from 10:55 UTC every slice logged checked 0, rejected 12. 540 live request pages (456 from X, 84 from the other source) were saved in rejected_items as 'page gone', never read, and never retried; market_listings held 0 rows. One of them was opened live with Firecrawl (maxAge 0) and answered 200 with a normal request page, so the page was not gone.
Files changed: lib/engine/firecrawl.ts (scrapeMarkdown, PageGoneError, readPage), lib/engine/runner.ts (isGone).
What it does now: on a 404 or 410 the page is asked for once more as a live copy (maxAge 0). Only a successful read whose own page status is 404 or 410 counts as gone. Any other failure keeps Firecrawl's answer text in the live log, is not saved as gone, and 5 in a row pause the engine with that text.
Owner must do: after the Vercel build is green, the 540 wrongly blocked rows are cleared from rejected_items (reason like 'page gone%'), then Resume engine and Run research. Read the live log for the first slice.
Not done: tsc, next build, live run. Root cause of the original HTTP 404 is not proven; cached 404 is the likeliest guess, and the new log text will show the real one if it comes back.
Next feature note number: 052.
