# 086. Live stream and a button that always searches (2026-12-14)

- Why the button did nothing: only 8 search phrases exist and a phrase used in the last 3 hours is not "due", so right after a round the press found "0 searches ready". Now a manual press with nothing due searches the phrases used longest ago (`oldestOpeners`, `catchall-calc.ts`; used in `dueOpeners`, `catchall-run.ts`). Each press costs about 2 searches (about 8 to 12 credits) and counts against the 170 cap.
- Live activity (`app/admin/live-log.tsx`, `live-log.css`): one card per web search (`lib/engine/log-groups.ts`): spinner while it works, tick when done, the result as its summary, and a dropdown with every line inside (new lines slide in). The running card opens by itself; a hand toggle is kept. Identical single lines fold ("x3"). The page asks every 1.5 seconds. The Saved, To check and Errors chips show flat lines.
- The runner now writes a line for every result it skips ("skipped (reason): address"), and "got N results, checking each one", so the dropdown shows what happened inside. Log lines are trimmed after 2 days by the existing nightly job.
- Find leads now: when Market Square and X are over today's credits, the message and log line say so instead of "begin within a minute".
- Tests: 209 pass. Checked by rendering the cards at phone width. Not checked live on the owner's phone.
