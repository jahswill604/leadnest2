# 005 Mobile typography and spacing pass
Date: 2026-12-11.

## What was made
CSS-only pass at the end of `app/globals.css` (research: Smashing Magazine mobile typography guide, web.dev typography, Digital.gov tap targets, Learn UI font sizes).
- Body 16px, line-height 1.55; h1 1.9rem, h2 1.5rem, h3 1.05rem on phones (1.75rem on screens 380px wide or narrower).
- 20px side gutters (16px at 380px and below); card padding 18px; smaller card text (0.95rem).
- Reading text left-aligned on phones (section headings no longer centred); `text-wrap: pretty` and `overflow-wrap`.
- Compact key-facts tiles, engine panel, niche tiles, chips, CTA band.
- Tap targets stay 48px or more.

## Tested
Script checked every text line on `/`, `/pricing`, `/faq`, `/how-it-works` at 360px and 390px: none closer than 15px to the screen edge. `tsc` passes.

## Owner must do
Check on the iPhone and tell me anything still too big.

## Next
Phase 4 chunk 11: onboarding step 1.
