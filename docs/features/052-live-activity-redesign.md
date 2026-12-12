# 052 Live activity redesign
2026-12-12
What was made: the Live activity box on /admin is rebuilt. Order inside the card: stats tiles (Leads, Market Square credits today, X credits today), a Now strip (spinner, current step, latest line; amber when paused, plain Idle when nothing runs), All / Saved / Errors chips, then one fixed-height feed that scrolls inside the card, newest line first.
Files added or changed: app/admin/live-log.tsx (rewritten), app/admin/live-log.css (new), app/admin/page.tsx (passes paused to LiveLog).
What the user sees: the running step sits right under the stats, the page no longer grows with every step, saved leads are highlighted and errors are red.
Decisions and why: one flat feed instead of collapsible steps, so nothing is hidden and the newest line is always at the top. Old .adm-step styles in admin.css are now unused and can be removed later.
Owner must do: open /admin on the phone, check the layout at phone width, tell me what looks off.
Not done: tsc, next build, browser check. The feed shows the newest 80 lines the server returns.
Next feature note number: 053.
