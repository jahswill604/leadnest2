# Feature 073g: Unclear filter menu counts narrow as you filter

Date: 2026-12-13. Follows 073f.

## Why
The number beside each menu option counted all waiting posts, so after picking a filter the numbers no longer matched what picking another option would show.

## What changed
- `lib/engine/unclear-calc.ts`: new `narrowFacets(rows, filters, now)`. Each menu counts the posts that pass every OTHER active filter (not its own), so the number says what picking that option would give. The contact box count works the same way.
- `app/admin/unclear/page.tsx`: the menus list the same options as before (taken from all waiting posts, so the chosen option never disappears) but show the narrowed numbers.
- `lib/engine/unclear-calc.test.ts`: new test for the narrowing.

## Not changed
The Delete all N job posts button still counts all waiting job posts (it is recomputed on the server and not affected by filters).

## Run and not run
Run: the pure logic test with Node's test runner (6 of 6 passed, on a copy of the files with type stripping).
Not run: the Vercel build and the live page.
