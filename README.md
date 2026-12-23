# Examination (EduRank + BookRank)

```
index.html            launcher
paper/                shared papers (sub-folders = categories) + index.json (built automatically)
edurank/edurank.html  EduRank Studio  (copy EduRank_Studio_v3.html here)
bookrank/             second app
tools/ .github/ docs/ build-manifest script, GitHub Action, plans
```
Start with `docs/REPO_PLAN_AND_ANTIGRAVITY_GUIDE.md`.

Offline test: `node tools/build-manifest.mjs`, then `python -m http.server` here, open http://localhost:8000/edurank/edurank.html.
Publish: Settings → Pages → Deploy from branch → `main` / root. Use lowercase folder names (`paper`, not `Paper`).
