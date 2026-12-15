# LeadNest HANDOFF 95 (15 December 2026)

Follows Handoff 93. Covers features 094 (launch polish) and 095 (lead cards and Saved). Owner rules are unchanged (see `HANDOFF.md`).
Feature notes: `docs/features/094-launch-polish.md`, `docs/features/095-lead-cards-and-saved.md`.

## 1. Where the code is
- Work branch `094-launch-polish` (4 code commits on top of `ui-092-lead-buttons` da8286a): 6834e3a, 8e9be59, 8b5b635, 8c7f990.
- MERGED into `main` on 15 December 2026 as pull request #1, merge commit 7c22d92. This includes the feed redesign (093) that was unmerged before.
- Live project: Vercel `leadnest2`, Supabase ref `ppnarptiwftdgkwstklt`.

## 2. What was verified, and what was not
Run on the pushed branch (fresh clone, compared with the tested workspace):
- `npx tsc --noEmit`: clean.
- `npm test`: 248 pass, 0 fail (244 old, 4 new in `contact-buttons.test.ts`).
- `next build`: compiles. The Google font was replaced by a stub in a scratch copy, because the sandbox has no internet. The Vercel production build of the merge (real font) is READY, see section 9.
- Lead cards rendered with sample data (WhatsApp, Call, profile only, no contact): the buttons and links were correct.
- Live database checked read-only: `saved_leads` exists, row level security is on, 0 rows. 1 profile exists.

NOT verified (do these first on a phone):
- A real sign-up through Clerk, onboarding, saving, the feed with real leads.
- Tapping Save against the live database (code written to the existing policies, never run live).
- Appearance on a phone: card spacing, button sizes, the Saved status pills, long posts.

## 3. Feature 094: launch polish
Lead feed (`app/dashboard/page.tsx`, `components/feed-v2.css`)
- Category, freshness and top stat choices with 0 leads are hidden. The selected one always stays so it can be cleared. A row with only one useful choice is hidden.
- New user with no leads: "Your lead feed" and one empty state, no search box or filters.
- Three separate messages: could not load, no leads yet, no leads match the filters.
Onboarding (`components/OnboardingWizard.tsx`, `app/onboarding/page.tsx`, `app/onboarding/actions.ts`)
- Three steps: niches, location, lead strength. Step 3 also shows the fixed 28 day window and a note that alerts are coming soon.
- Opens pre-filled when edited from Settings (Cancel and Save changes buttons). New people use a draft in sessionStorage; unknown values are dropped.
- Removed "Which leads do you want?" (looking / agent / both): nothing read it. Removed the email alert tick box: nothing sends email.
- Step 3 title was "Which leads should alert you?" but the choice changes what is SHOWN. Now "How strong should your leads be?".
- The save action now writes `profiles` and then `onboarding_completed`. It no longer writes `lead_type` or `alert_preferences`.
Settings (`app/dashboard/settings/page.tsx`): preferences summary, Edit preferences, account email, Sign out, Contact us.
Public copy: nothing says LeadNest alerts or notifies you any more (home, about, how it works, pricing, sign-up side panel, call-to-action band, privacy, site description, engine card). The sign-up panel said 14 days; now 28.
Removed the internal "Draft policy / have a lawyer review" notes from the public Privacy and Terms pages (the text is unchanged; a lawyer still needs to review it).
Test fix: `lib/engine/business.test.ts` imported `./business.ts`, which `tsc` rejects (TS5097).

## 4. Feature 095: lead card, Save, Saved
Card (`components/LeadCard.tsx`, `components/lead-card.css`), used by the feed and by Saved
- Header: category icon, category, age and source name, freshness badge, bookmark button.
- Body: the post, then tags (area, budget, Urgent, poster handle).
- Buttons come from `lib/engine/contact-buttons.ts` and the owner rules of 14 December: number + "WhatsApp" = green WhatsApp button (wa.me link); number + "call", or no word = Call (tel link); both words = both. WhatsApp call alone = WhatsApp only.
- Second row: Show post, Show profile (new tab, `noopener`). With no number, Show profile becomes the main blue button.
- New rules: (a) a Nigerian mobile number written in the post counts when the contact field has none (`phoneInText`); (b) a contact value equal to the post address is not a profile.
- Source name: `sourceLabel()` in `lib/lead-view.ts` (e.g. marketsquare.africa becomes Market Square Africa).
Save
- `app/dashboard/lead-actions.ts` (server actions `setSaved`, `setLeadStatus`): the user id comes from the Clerk session, never from the browser; the lead id must be a UUID; the status must be one of saved, contacted, won, lost.
- Uses the EXISTING table `saved_leads` and its policies. No migration. Double tap on Save does nothing (insert ignores duplicates), so a status is never reset.
- `components/SaveButton.tsx`: instant, goes back with "Not saved. Try again." on failure. `components/StatusPicker.tsx`: same for status.
- Saved page `app/dashboard/saved/page.tsx`: newest first, status chips (hidden when only one status exists), empty and error states. The Saved tab is back in `lib/app-nav.ts` (Leads, Saved, Settings, Help).
- A saved lead disappears when the lead expires (28 days), because the table cascades on delete. Say this to users if asked.
Shared code: `lib/lead-view.ts` (Lead type, statuses, age, freshness, source name). Removed `.fv-card` styles. `components/lead-actions.css` is no longer used (it could not be deleted with the GitHub tool; delete it by hand).

## 5. Owner rules that this work kept
- Onboarding has no business, budget or "what you sell" step. Only hot, or hot and warm. Window fixed at 28 days. City fixed to Port Harcourt.
- Hot up to 7 days, warm 8 to 14, cold 15 to 28; a cold lead shows only if its score is 50 or more.
- No lead names, handles or phone numbers in the repo (tests use a made-up number).
- Known gap 3 in `HANDOFF.md` said to ask before changing public text. The owner asked for an accurate launch, so the alert and saved claims were corrected. The "every 24 hours" and "28 days" statements were NOT touched.

## 6. LAUNCH BLOCKERS (owner action, nothing to do in code)
1. Clerk is a TEST instance (`pk_test`, `sk_test` in `.env.production`). Create a Production instance, put the live keys in Vercel, redeploy. Until then users see a development banner and the user cap is low.
2. The Clerk SECRET key is in the public repo (`.env.production`). Roll it in Clerk, set the new one only in Vercel, then delete the line. The old key stays in git history, so rolling it is the real fix.
3. `SITE.contactEmail` in `lib/site.ts` is empty. Contact and Privacy say "coming soon", but Privacy promises removal on request. Give a real address.
4. Privacy and Terms need a lawyer's review.
5. Public text says scans run "every 24 hours". Engine notes say 72 hours and search rounds. Decide what is true, then change `Engine.tsx`, `app/page.tsx`, `lib/site.ts`.
6. Check in Vercel: `ADMIN_USER_IDS`, `GROQ_API_KEY`, `CRON_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, Clerk keys, Supabase keys.

## 7. Known weak spots
- No alerts exist (email, WhatsApp, Telegram). Pricing lists them under Pro; onboarding and Settings say "coming soon".
- Saved leads have no notes field in the UI (the column `note` exists).
- The profile shown is whatever the engine stored in `contact`. For leads from some sources it is the poster's profile; if none was stored there is no profile button. Poster handles from `poster` are shown as text only.
- Feed reads up to 1000 leads and filters in code. Fine for now; move filters into the query when the table grows.
- `components/lead-feed.css` still holds old `.lf-act` rules that nothing uses.

## 8. Phone test list (about 10 minutes)
1. Sign out, sign up with a new email: the side panel says 28 days. Finish sign-up: you land on onboarding.
2. Pick two niches, Continue, Continue, Finish: you land on the feed. No 0-count chips.
3. Feed: a card with a phone shows Call; "WhatsApp me" shows the green button and opens WhatsApp; Show post opens the post; Show profile opens the poster.
4. Tap the bookmark: it fills. Reload: still filled. Open Saved: the lead is there.
5. On Saved change the status to Contacted, then Won: it stays after reload. Tap the bookmark again: the card leaves.
6. Settings: Edit preferences opens pre-filled. Change one thing, Save changes, check the feed.
7. Sign out from Settings. Open Privacy and Terms: no draft notice.
8. Turn the phone sideways and use a small phone: no buttons cut off.

## 9. Merge status
- Pull request #1 (`094-launch-polish` into `main`) is merged, merge commit 7c22d92. The code on `main` is identical to the code that was tested on the branch.
- Vercel production deployment of 7c22d92: READY (checked 15 December 2026). That proves the real build, with the real font, works. It does not prove the app works for a user: do the phone test in section 8.
- This handoff and the feature notes were added to `main` afterwards (docs only).
- To undo: in Vercel, open Deployments and promote the deployment of commit f98eb9a ("091: audit pass") to production. The new Saved and onboarding changes then go away; nothing in the database needs changing.

## 10. NEXT STEPS (in this order)
Owner, before telling anyone the app is open:
1. Do the phone test in section 8 on the live site and send back anything that looks wrong or fails.
2. Clerk: make the Production instance, add the live keys in Vercel, then roll the secret key and delete it from `.env.production` (section 6, items 1 and 2).
3. Send a real contact email (section 6, item 3).
4. Say which is true for the scan timing: every 24 hours or 72 hours (section 6, item 5).
5. Get Privacy and Terms reviewed by a lawyer.
AI agent, one small chunk per turn:
1. Fix whatever the phone test finds. Nothing else starts before this.
2. Audit the public pages on a phone (home, how it works, niches, pricing, FAQ, about, contact, sign-in, sign-up). In 094 these were checked for wrong claims only, never looked at on a screen. This is the "home page and public pages" item left from Handoff 93.
3. Put the real contact email in `lib/site.ts` and fix the scan timing text when the owner answers.
4. Alerts (email first). Needs an owner decision on the sender service, a table for what was already sent, and a scheduled job. Until built, keep the "coming soon" wording.
5. Small items: a notes box on saved leads (column `note` exists), delete `components/lead-actions.css` and the unused `.lf-act` rules, move the feed filters into the database query when the leads table grows.
6. Engine work from `HANDOFF.md` (Handoff 88 list: verify 089 live, speed, noise, X coverage, agent runner). It is separate from this app work and should get its own handoff.
