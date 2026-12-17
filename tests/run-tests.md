# Test run instructions
1. Build and open the game in Full page mode (URL contains `play=1`).
2. Paste `tests/smoke.js` in the browser console (wrapped in an async function) or run it with the cloud browser `execute-js`. It returns PASS/FAIL per check.
3. Manual checks (need a real iPhone): landscape Full page, thumb joystick feel, radio sound (silent switch off), tilt steering, job completion.
4. Record results in `tests/results-vN.json` and update `tests/CHECKLIST.md`.
