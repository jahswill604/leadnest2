# 082m. The app's own niches come first

Owner saw "plumber", "rent", "tailor" in the search, none of which are niches in the app. Rule: search the app's 9 niches first; other niches may be added after, never before.

- `lib/engine/agent-open.ts`: `nicheFirst(extras)` text in the open all-niches brief, the sweep brief and the follow-up brief: the listed niches come first, with several searches each; words like plumber or tailor are only examples inside a niche; the agent works and tags by niche name. Only after that, and with at most about a quarter of the credits, it may look for requests outside the list and tag them "Other: <what it is>". Follow-up rounds do not allow extras.
- `GOOD_ALL`: example posts now mix niches (flat, used car, phone, plumber, caterer and decorator, aso ebi, driver) instead of leading with a plumber. The single-thing brief names the app's niches.
- `assemble()`: already-found links now fill whatever room is left under 9,900 characters (was a fixed 1,800), so the longer text never goes over 10,000. With the real 9 niches and 400 links: open 9,856, sweep 9,861, follow-up 9,836.
- `agent.ts`: schema niche field allows "Other: <short name>".
- `deep.tsx`: results are grouped by the app's niche order (tagged with the niche), "Other niches (not in your app)" is a separate group at the bottom; tally adds "Your 9 niches: N kept" and "Other niches: N found, N kept, kinds: ...". Placeholder is now "for example: need a 2 bedroom flat" (also on Search everywhere).
- Tests: all pass (`tsx --test lib/engine/*.test.ts`); `tsc --noEmit` shows only the old `business.test.ts` error. NOT run: Vercel build, live run.
