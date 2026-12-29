# Contributing & Builder Guide

Welcome to **Examination Studio**! This guide covers everything you need to add papers, improve existing apps, or build new tools in the suite while keeping the repository fast, offline-first, and rock-solid on GitHub Pages.

---

## Prerequisites

- **No bundler or `npm install` required** for any app.
- **Node.js 20+** — only for running the CLI utilities under [`tools/`](tools/).
- **Python 3** (or any static HTTP server) — for local testing.

---

## 1. Adding or Updating Exam Papers

1. **Choose the right lowercase folder** under [`paper/`](paper/) (e.g. `paper/cet-graduate/topic-tests/`). GitHub Pages is case-sensitive.
2. **Follow the shared JSON contract** documented in [`paper/README.md`](paper/README.md):
   - Always include `config.examTitle`, `config.bookletNo`, and a non-empty `questions` array.
   - Check the next free `bookletNo` / `omrNo` before authoring:
     ```bash
     node tools/suggest-next.mjs paper
     ```
   - Never reuse a `bookletNo` across the repository.
   - Store diagrams/images as files under `paper/<category>/assets/` referenced by relative path rather than embedding huge base64 strings.
3. **Update category metadata** in [`paper/folders.json`](paper/folders.json) if introducing a new folder or sub-series regex.
4. **Rebuild the manifest and validate everything:**
   ```bash
   node tools/build-manifest.mjs paper
   node tools/check-papers.mjs paper
   ```
   Fix any errors (invalid JSON, missing options/answers, duplicate `bookletNo`, or duplicate `paperCode` in the same folder) before committing.

> **Tip:** Never edit `paper/index.json` or `paper/index.meta.json` by hand — both are generated automatically locally and by [`.github/workflows/manifest.yml`](.github/workflows/manifest.yml).

---

## 2. Building or Updating Apps

Each app in Examination Studio lives in its own lowercase directory as a single self-contained HTML file (e.g. `edurank/edurank.html`, `bookrank/bookrank.html`).

### Golden Rules for App Changes
- **Classic scripts only** — No ES module imports (`import`/`export`), no build steps, no runtime npm dependencies.
- **Relative links only** — Always use paths like `../paper/` or `../shared/library.js` so apps work on GitHub Pages subpaths, `localhost`, and `file://`.
- **Dual-mode parity** — Every app must run both:
  1. Over HTTP(S) using [`shared/library.js`](shared/library.js) to load the manifest and fetch individual papers on demand.
  2. Offline via double-click (`file://`) using local JSON file import.
- **Respect storage isolation** — Use a dedicated prefix per app (`bookrank_*`, `revision_*`, `omr_*`, etc.). **Never rename or delete existing user `localStorage` or IndexedDB keys** (e.g., EduRank progress/history keys).
- **Use `onUpdate` with `EXAM_LIB.getManifest`** — Whenever an app reads the manifest via `window.EXAM_LIB.getManifest`, always pass an `onUpdate(freshManifest)` callback so live background revalidation updates the UI immediately when new papers ship.

### Adding a New Companion Tool
1. Create a lowercase folder (e.g. `my-tool/my-tool.html`).
2. Load `../shared/library.js` (and optionally `../shared/tour.js`) with classic `<script>` tags.
3. Add the page to `CORE` in [`sw.js`](sw.js) and bump the `CACHE` version (e.g. `examination-studio-v6`).
4. Add a launch card in [`index.html`](index.html) and update the suite table in [`README.md`](README.md).
5. Include a `← Hub` link (`../index.html`) in the tool header.

---

## 3. Caching & Service Worker Checklist

Whenever you modify `shared/library.js`, `sw.js`, or any core app asset cached by the Service Worker:
- Bump `CACHE` in [`sw.js`](sw.js) so returning browsers purge stale cached assets.
- Keep `paper/index.json` and `paper/index.meta.json` **network-first** in `sw.js` (never stale-first), because `shared/library.js` handles instant `localStorage` SWR caching.
- Never pair a remote `index.meta.json` hash with a `manifest` whose `papers.length` does not match `meta.count`.

---

## 4. Verification Before Pushing

Run these checks before opening a PR or pushing to `main`:

```bash
# 1. Rebuild manifest & metadata
node tools/build-manifest.mjs paper

# 2. Validate every paper in paper/
node tools/check-papers.mjs paper

# 3. Serve locally and inspect in a browser
python3 -m http.server 8000
```

Open `http://localhost:8000/` and the app(s) you edited, and verify:
- Zero console errors or uncaught exceptions.
- Exact paper counts match `paper/index.json`.
- Layout works cleanly on both desktop and mobile viewports.
- Core offline import (`file://`) still works.

---

## 5. Pull Request & Commit Conventions

- Keep commits focused and descriptive (e.g. `Fix SWR cache poisoning in shared/library.js`, `Add 25 REET Pre L-1 papers`).
- Keep automated checks green:
  - [`.github/workflows/check-papers.yml`](.github/workflows/check-papers.yml)
  - [`.github/workflows/manifest.yml`](.github/workflows/manifest.yml)
- Ask before moving or deleting files outside the scope of your change.

For the architectural philosophy behind these rules, read [`docs/DESIGN_PRINCIPLES.md`](docs/DESIGN_PRINCIPLES.md).
