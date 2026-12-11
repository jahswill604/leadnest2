# 012 Freshness fixed at 28 days (14 and 7 day options removed)
2026-12-11, commit `b4ffb62`

What was made: the owner removed the "Last 14 days" and "Last 7 days" choices from onboarding step 3. Freshness is now a single fixed value of 28 days. There is no question to answer for it.

Files changed: `components/OnboardingWizard.tsx` only. The `WINDOWS` list, the `WindowDays` type and the `windowDays` state are gone. A constant `WINDOW_DAYS = 28` drives a fixed, locked card (reuses `.choice`, `.choice-on`, `.choice-fixed`; no new CSS). The session draft no longer stores a window.

What the user sees: step 3 shows "How fresh are the leads?" with one locked card, "Last 28 days". Nothing to tap.

Decisions and why: a single radio option is not a real choice, so it is a locked card like the in-app alert card. Users can never pick a shorter window, in onboarding or in settings.

Step 2 note: the neighborhoods dropdown (collapsible, closed by default, Port Harcourt card fixed above it) was already built in the code; nothing changed there.

RULES FOR FUTURE AGENTS: do NOT add 14 or 7 day options back. Do NOT add a freshness control to dashboard filters or settings. Chunk 15 saves `profiles.window_days = 28` for every user.

Not run through `next build` (no sandbox network); Vercel builds it.

Owner must do: nothing new.

Next: chunk 14b (28 days in database and public copy), then chunk 15 (save onboarding).
