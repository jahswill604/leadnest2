# 044 Research state and buttons
2026-12-12
What was made: the Research box on /admin now shows one clear state (RUNNING, PAUSED or IDLE) and only the buttons that fit it. Running: Pause research and End this research. Paused (research open): Resume research (clears the pause, then asks the server for the next step) and End this research. Paused with no research: Resume engine. Idle: Run research now. The old 'Continue research' button is gone; it showed whenever a research was open, so it looked unchanged after a tap. Buttons flip at once on tap; the page still checks the server every 5 seconds, so an automatic pause (credits, failures) shows as PAUSED with its reason.
Files changed: app/admin/research-panel.tsx, app/admin/page.tsx (top banner, pause state passed down, old page-level Pause/Resume removed, Stop everything kept).
Checked: tsc clean in a clone. Not run live.
Owner must do: open /admin after the Vercel build and report what the Research box shows.
