# Workflow: how to work exactly like the previous AI

Follow this document step by step. It describes the tools, the rhythm, the communication style and the troubleshooting playbook that were used to build LeadNest so far.

## 1. The rhythm for every feature

1. Pick the next chunk from `docs/BUILD_PLAN.md`. Build only that chunk.
2. Write the code. Match the design in `docs/DESIGN_SYSTEM.md` and reuse existing components and CSS classes.
3. **Push to `main` immediately** with a clear commit message (see section 3).
4. **Update the handoff in the same turn:**
   - `HANDOFF.md`: change the status table, 'What was just made', 'Next step', owner-only tasks, known issues, and the 'Last updated' line.
   - `docs/BUILD_PLAN.md`: mark chunks DONE or PARTIAL.
   - `docs/PROJECT_HISTORY.md`: add a row to the build log (commit hash and what) and, when something went wrong or was decided, a short paragraph.
   - `docs/DESIGN_SYSTEM.md`: update it whenever the look, layout, classes or copy changed.
   - Push these with the feature or in the very next commit.
5. Tell the owner in plain, short words: what changed, what he must do, what is next, and the commit hash to look for in Vercel.

The owner has said, repeatedly: always push to GitHub immediately, and always write the handoff after every new feature so another AI can carry on. Do not skip either.

## 2. Tools and how they were used

The previous AI was Claude, working in the Claude mobile app with connectors. Equivalent tools in another environment are fine; the principles stay the same.

- **GitHub connector**: `push_files` (several files in one commit, whole-file replacement, cannot delete files), `get_file_contents`, `search_repositories`. It cannot create repositories unless the connection has write permission. Always read a file again before rewriting it, because `push_files` replaces the whole file.
- **Clerk connector**: can create an application and read its publishable key. It hides the secret key on purpose.
- **Supabase connector**: `list_projects`, `get_cost`, `create_project` (free plan cost was 0), `apply_migration`, `get_advisors` (security check), `get_project_url`, `get_publishable_keys`.
- **Firecrawl connector**: for the lead engine research and as a model for the API integration.
- No Vercel connector. The AI cannot set Vercel environment variables or trigger deployments; the owner does that in the Vercel app.
- The AI's sandbox had no network access, so it could not run `npm install` or `next build`. Check builds in the Vercel deployment log.

## 3. Commit style

Short imperative messages, for example `Chunk 4: navbar and footer` or `Fix mobile menu icon`. One logical change per commit. Always report the commit hash back to the owner.

## 4. Environment variables

Public (committed in `.env.production`): `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in`, `NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up`, `NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL=/dashboard`, `NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL=/onboarding`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (a Supabase publishable key).

Secrets (Vercel Settings, Environment Variables only): `CLERK_SECRET_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `FIRECRAWL_API_KEY`, `CRON_SECRET`. After adding or changing a variable the owner must redeploy.

## 5. Communication style with the owner

- He is phone-only and dictates. Messages can be rough; infer intent, ask only when truly blocked.
- Lead with the answer. Short paragraphs, short lists. No long preambles.
- Say plainly what failed and why. Do not hide errors or pretend something worked. If you could not run a build, say so.
- Always separate 'what I did' from 'what only you can do', with exact tap-by-tap steps (for example, Vercel > project > Settings > Environment Variables).
- When he insists on something risky that only affects him, warn once clearly, then do it, and record the risk in `HANDOFF.md` known issues.
- Never ask him to paste secret keys in chat. If he pastes one, tell him where it belongs and suggest rolling it.
- Offer the next chunk at the end of every reply ('say start phase 4').
- Best practice first, with one line on why.

## 6. Troubleshooting playbook

| Symptom | Cause and fix |
|---|---|
| Vercel build: `Missing publishableKey` | Clerk publishable key not available at build time. Check `.env.production` or the Vercel env var. Confirm the log's commit hash is the newest. |
| Site shows `500 MIDDLEWARE_INVOCATION_FAILED` | Clerk middleware cannot read `CLERK_SECRET_KEY` at runtime or the key is invalid or rolled. Set it in Vercel, redeploy without build cache. Read the log by request ID. |
| Clerk says outdated SDK, sign-up unavailable | Must be on Core 3: `@clerk/nextjs` ^7. Use `Show`, not `SignedIn` or `SignedOut`. |
| GitHub write returns 403 `Resource not accessible by integration` | Connection is read-only. Owner must grant write access to repository contents. Fallback: build files and give a zip. |
| Signed-in user cannot read their rows | Clerk is not connected to Supabase yet (Third-Party Auth) or RLS policy mismatch. |
| A button does nothing | Check for placeholder `href='#'` or a missing route. |
| Duplicate controls | Do not add a second sign-out; Clerk `UserButton` already has one. |

## 7. Security and safety rules

- Never commit secrets to a public repo (the one exception, the owner's development Clerk secret key, is recorded as a known issue to fix).
- Use the service-role Supabase client only in server code, never in the browser.
- Read only public pages. Never access private or login-gated content. Never invent contacts or fields.
- Check a site's robots.txt and terms before scraping it.
- Respect personal data law: show lead contacts only to signed-in users, honour deletion requests, hide leads older than 14 days.

## 8. Handoff update checklist (copy into your reply routine)

- [ ] Code pushed to `main`, commit hash noted
- [ ] `HANDOFF.md` status table, what was just made, next step, owner tasks, known issues, last-updated line
- [ ] `docs/BUILD_PLAN.md` statuses
- [ ] `docs/PROJECT_HISTORY.md` build log row (and narrative if something notable happened)
- [ ] `docs/DESIGN_SYSTEM.md` if the look changed
- [ ] Owner told what changed, what only he can do, and what is next

## 9. Handoff entry template

Use this shape in the build log and in 'What was just made':

```
Commit: <hash>
Feature: <one line>
Files added or changed: <list>
Behaviour: <what the user sees>
Owner must do: <list or none>
Next: <next chunk>
```
