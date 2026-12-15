# Feature 101: locked niche panel, regrouped Settings, Delete account

Branch `101-locked-niche-settings-delete`. No database change.

- Locked niche panel (`components/OnboardingWizard.tsx`, step 1, used by onboarding and Edit preferences). Free plan, already following one niche, taps another: nothing changes until the person picks. Panel: "Free includes 1 niche", buttons "Switch to <niche>", "See Pro" (Settings plan card when editing, Pricing otherwise) and "Keep <niche>". The last niche can never be removed. The real limit is still enforced on the server and in the database (feature 085a); this only mirrors it.
- Settings (`app/dashboard/settings/page.tsx`) regrouped in the Handoff 97 order: Account (email, plan), Lead preferences, Your plan, Support and legal (Help, Contact, Privacy, Terms, Sign out), Delete account last. Editing is still through the Edit preferences wizard; the instant-save version from Handoff 97 section 6 is NOT built.
- Delete account (`components/DeleteAccount.tsx`, `app/dashboard/settings/account-actions.ts`). Plain red text, opens a confirm panel, the person types DELETE. The server checks the word again, deletes the person's rows in `hidden_leads`, `pro_waitlist`, `saved_leads`, `alert_preferences`, `profiles` (the first two may be missing and are skipped), then deletes the Clerk user. The user id always comes from the session. The owner account (ADMIN_USER_IDS) is refused by the server and the button is hidden for it. If the rows fail the sign-in is kept; if only the Clerk step fails, the person is told and can tap again.
- New CSS: `components/settings-101.css` (uses `--danger` if it exists, else a fallback red).

NOT run: `tsc --noEmit`, `npm test`, the Vercel build, any test on a phone, any real deletion. Test with a throw-away account, never the owner account.
Undo: do not merge the pull request, or in Vercel promote the deployment of the commit before it.
