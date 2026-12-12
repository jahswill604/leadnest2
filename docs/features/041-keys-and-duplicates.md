# 041 Key panel and duplicate merge
2026-12-12
What was made: /admin shows the number of Firecrawl keys and credits left per key. A database trigger skips a new lead whose text matches an existing one (same contact, or 60+ characters).
Limits: exact text match after removing case and punctuation, not fuzzy. Existing rows are not changed. A skipped duplicate may still be logged as SAVED.
Not run: live test.
