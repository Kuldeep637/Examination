# Rules for AI agents working in this repo

You are working in the `examination` repo (GitHub Pages, no build step). Read `docs/REPO_PLAN_AND_ANTIGRAVITY_GUIDE.md` first.
BookRank authors and prints papers; EduRank reads them; `paper/` JSON is the shared contract and must stay backward compatible.
Hard rules: relative links only; plain HTML/CSS/JS with classic scripts (no ES modules, no npm for the apps); every app is a
single HTML file that must work when double-clicked (offline) and on a local server; never rename or delete existing
localStorage/IndexedDB keys or features; give each app its own storage prefix; lowercase folder names. Before finishing a task:
run `node tools/build-manifest.mjs`, serve the repo with `python -m http.server`, open the page in a browser, check the console
for errors, and report what you tested. Ask me before deleting or moving anything outside the task.

See docs/REPO_PLAN_AND_ANTIGRAVITY_GUIDE.md for the full plan.
