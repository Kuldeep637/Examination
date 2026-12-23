# Examination repo — plan and Antigravity guide

## 1. Verdict and roles
Good plan: one repo, one shared `paper/` library, one launcher, two apps with different jobs.
- **BookRank = author + printer.** Creates papers, prints them in booklet style (A4 / folded booklet, answer key, OMR), and exports the paper `.json`.
- **EduRank = reader.** Loads the same papers from `paper/` for CBT exams, practice, analytics.
- **`paper/` = the shared library** between them.

```
BookRank (create / edit / print) ──export .json──▶ paper/<category>/ ──git push──▶ GitHub Pages ──▶ EduRank (study)
                                                   ▲                                   │
                                  BookRank also reads ../paper/ to reprint old papers ◀─┘
```
GitHub Pages is read-only, so BookRank cannot save into `paper/` online. Two ways to add a paper:
1. **Download** the `.json`, put it in the right `paper/` folder of your local copy, commit and push.
2. **Better (desktop Chrome/Edge):** BookRank asks once for your *local repo folder* (read-write folder access) and saves straight
   into `paper/<category>/`. You only commit and push. (Not available on phones — phones just read.)

## 2. Final structure (lowercase everywhere)
```
examination/                      <- repo name (GitHub Pages is case-sensitive)
├─ index.html                     launcher
├─ .nojekyll   AGENTS.md
├─ paper/                         SHARED
│  ├─ index.json                  built by the Action — never edit by hand
│  ├─ reet-mains/  reet-pre/  old-examination/  cet-12th/  cet-graduate/
│  └─ README.md                   paper JSON format (the contract)
├─ edurank/   edurank.html   README.md
├─ bookrank/  bookrank.html  README.md      (+ fonts/ if you want local Hindi fonts)
├─ tools/build-manifest.mjs
├─ .github/workflows/manifest.yml
└─ docs/
```
Keep explicit file names (`edurank.html`): folder links don't open their index page when files are double-clicked, but
`edurank/edurank.html` works offline and online.

## 3. Rules that make it work
1. **Relative links only.** Launcher → `edurank/edurank.html`. Both apps read `../paper/`. Never `/paper/...` or `https://...`.
2. **The paper JSON is the contract.** BookRank writes it, EduRank reads it. Only add fields; never rename or remove them. Document it in `paper/README.md`.
3. **Storage is shared by every app on the same site** (all pages under `USER.github.io`, including your other projects).
   Each app uses its own key prefix and IndexedDB name (`edurank_*`, `bookrank_*`).
4. **No build step, no ES modules** (`type="module"` is blocked when a file is double-clicked). Plain HTML + classic `<script>`.
5. **Each app stays one HTML file** until real code is duplicated; then move shared parts to `shared/*.js` (classic scripts).
6. **Folder = category.** Folder names become EduRank Library groups. Display names/order later via `paper/folders.json`.
7. **Papers are public** if the repo is public.
8. **Offline first:** everything must work by double-click before it is allowed to depend on a server.

## 4. Launcher (`index.html`)
- Loading screen (reuse your TWEELVE intro, 2–3 s, skippable) → **always shows both cards**: EduRank and BookRank (+ "Coming soon" slots).
- If an app was used before, show a **"Continue with EduRank ▸"** strip above the cards (`localStorage` key `examination_last_app`).
  It never opens an app automatically.
- Phone-first, big touch targets, no external fonts/scripts, works from `file://`.

## 5. BookRank-specific decisions (settle these before building it)
- **Booklet numbers:** BookRank should *suggest the next number* by reading `paper/index.json` (every paper lists its `bookletNo`):
  highest number in the series + 1. This avoids duplicates, which would break EduRank's ordering/grouping.
- **Images/diagrams in questions:** base64 images inside the JSON make papers huge (slow sync, 1 GB repo limit). Prefer image files in
  `paper/<category>/assets/` referenced by relative path. Check that EduRank resolves such paths before you start using them.
- **Fonts:** printing Hindi needs the font present. Embed or ship local font files in `bookrank/fonts/` so printing works offline.
- **Print layout:** use print CSS (`@page`, page-break rules). Folded-booklet page order (imposition) is a separate "export PDF"
  mode; build normal A4 first.
- **Print to PDF** from the browser is enough for v1; no server needed.

## 6. Phases (test each: double-click → local server → GitHub)
| # | Task | Done when |
|---|---|---|
| 1 | Create folders; move `EduRank_Studio_v3.html` to `edurank/edurank.html`; add 3–4 sample papers in sub-folders | opens by double-click |
| 2 | `node tools/build-manifest.mjs`; `python -m http.server`; open `localhost:8000/edurank/edurank.html` | auto-sync imports papers, folder groups appear |
| 3 | Launcher `index.html` (section 4) | both cards + "Continue" strip work offline and on localhost |
| 4 | Push to GitHub, enable Pages (`main`, root), run the *Build paper manifest* Action once | live site syncs; second sync downloads 0 files |
| 5 | Upload the 150+ papers in batches; add `paper/folders.json` (titles + order) | Library shows your names/order |
| 6 | BookRank: open a paper from `../paper/` and print it | prints correctly on A4 |
| 7 | BookRank: create/edit a paper, suggest next booklet no., export `.json` | EduRank opens the exported file unchanged |
| 8 | BookRank: save directly into the local repo folder (read-write folder access) | file lands in `paper/<category>/` |
| 9 | Cloud sign-in (later; `CLOUD_ACCOUNTS_DESIGN.md`) | — |

## 7. Test checklist (every phase)
- Opens by double-click • opens on `localhost` • no red errors in the browser console • works on a phone via the Pages URL.
- Add one paper, rebuild manifest, sync: only that file downloads.
- Existing progress survives (never rename storage keys; add new ones).
- Exported paper from BookRank → loads in EduRank with the same title, booklet number, answers.

## 8. Common traps
- `Paper/` vs `paper/`: works on Windows, breaks on GitHub Pages.
- Duplicate booklet numbers; base64 images; missing Hindi font when printing; the browser serving an old cached HTML
  (show a version number in both apps).

## 9. Using Antigravity
I don't know Antigravity's exact rules-file name: put the block below in its project rules/instructions if it has them
(also saved as `AGENTS.md`), otherwise paste it as the first message of each task.

**Master prompt**
> You are working in the `examination` repo (GitHub Pages, no build step). Read `docs/REPO_PLAN_AND_ANTIGRAVITY_GUIDE.md` first.
> BookRank authors and prints papers; EduRank reads them; `paper/` JSON is the shared contract and must stay backward compatible.
> Hard rules: relative links only; plain HTML/CSS/JS with classic scripts (no ES modules, no npm for the apps); every app is a
> single HTML file that must work when double-clicked (offline) and on a local server; never rename or delete existing
> localStorage/IndexedDB keys or features; give each app its own storage prefix; lowercase folder names. Before finishing a task:
> run `node tools/build-manifest.mjs`, serve the repo with `python -m http.server`, open the page in a browser, check the console
> for errors, and report what you tested. Ask me before deleting or moving anything outside the task.

**Task prompts** (one per phase): "Do phase 1 only…", "Do phase 3: build the launcher per section 4…",
"Do phase 5: add `paper/folders.json` ({"reet-mains":{"title":"REET Mains","order":1},…}); extend `tools/build-manifest.mjs` to copy it
into `index.json` as `folders`; make EduRank's Library use the titles and order (fallback to folder name).",
"Do phase 7: in BookRank, read `paper/index.json`, suggest the next free `bookletNo`, and export the paper JSON in the existing format."
