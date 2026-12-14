# 092: Lead card buttons

Date: 14 December 2026. Branch: `ui-092-lead-buttons` (not merged).

## What changed
- WhatsApp button when there is a number and the post says WhatsApp.
- Call button when there is a number and the post says call, or says neither.
- Both when the post asks for both.
- Show post, and Show profile when there is a profile link.
- Main button is full width and blue. Green is only for WhatsApp.

## Files
- `lib/engine/contact-buttons.ts` and its test
- `components/lead-actions.css`
- `app/dashboard/page.tsx` (card buttons only)

## Checked
- The 9 button rule tests passed on Node 22.
- `npm run build` was not run here. Not tested on a phone.

## Known limits
- WhatsApp links are made for Nigerian numbers only.
- The words are matched in English. A post saying "don't call, WhatsApp" shows both buttons.
