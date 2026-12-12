# 043 Hidden reset
2026-12-12
What was made: /admin > Advanced > type RESET. Retry skipped pages (clears `rejected_items`) or Read everything again (also moves `market_listings` to `market_listings_archive`). SQL function `reset_reading`, service role only, refuses while research is open. Leads untouched.
Not run: live test.
