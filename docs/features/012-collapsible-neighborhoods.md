# 012 Onboarding step 2: neighborhoods are now a collapsible dropdown
Date 2026-12-11. Owner request.

What was made: on step 2 the city stays fixed to Port Harcourt (owner: "Port Harcourt is fine"). The neighborhood chips now sit inside a collapsible block that is CLOSED by default, titled "Narrow it to neighborhoods (optional)". The line under the title says "Showing all of Port Harcourt. Tap to add neighborhoods." or "N neighborhoods selected". Tapping it opens the chip grid, so a user who wants a narrower search can add context; everyone else just continues.

Files changed:
- `components/OnboardingWizard.tsx`: step 2 uses native `<details>` and `<summary>`; new state `areasOpen`; the block opens by itself when a restored draft already has neighborhoods.
- `components/onboarding-fields.css`: added `.fold`, `.fold-title`, `.fold-sub`, `.fold-body` (chevron drawn in CSS, 64px tap row).
- `HANDOFF.md`, this note.

Decisions and why:
- Native details and summary: works with the keyboard and screen readers, needs no extra script, and the chevron turns when open.
- Nothing about the saved data changed: still `profiles.neighborhoods` (empty means all of Port Harcourt) and `city`.
- `docs/BUILD_PLAN.md` spec for step 2 still reads correctly (optional preset chips); this only changes how they are shown. Reuse `.fold` for any other optional block (for example in settings).
- Not built or run by the AI (no network). Vercel builds it.

Owner must do: open the Vercel preview on iPhone, go to step 2, tap the neighborhoods row to open and close it, pick a few, go Back and forward, refresh. Send the Vercel log if the build fails.

Next: chunk 14b (change 14 days to 28 in the database and public copy), then chunk 15.
