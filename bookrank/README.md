# BookRank Studio (`bookrank/`)

**Role:** Author + printer — creates and edits exam papers, prints booklets (A4 or folded-booklet imposition, answer key, OMR sheet), and exports JSON files compatible with [`../paper/`](../paper/).

## Key Features
- **Selective Online Library** — Fetches the manifest first via `../shared/library.js` and downloads only the papers you pick.
- **Series-Aware Numbering & Duplicate Guard** — Auto-suggests the next free `bookletNo` / `omrNo` per series and warns about duplicates.
- **Direct Save to Local Repo** — Save exported paper JSONs directly into your local `paper/` folder on desktop Chrome/Edge.
- **Offline Devanagari Fonts** — Bundles `fonts/FreeSans.ttf` and `fonts/FreeSansBold.ttf` for reliable offline Hindi/Sanskrit printing.
- **Folded-Booklet Imposition** — Print-ready booklet pagination alongside standard A4 layouts.
- **Deep Links & Tour** — Supports `?paper=<path>` deep links from Hub/EduRank and `?tour=1` interactive walkthrough.

## Usage
- Entry point: [`bookrank.html`](bookrank.html)
- Works both **offline** (double-click `bookrank.html`) and **over HTTP** (`http://localhost:8000/bookrank/bookrank.html` or GitHub Pages).
- Storage prefix: keep any new keys prefixed with `bookrank_*` so they never collide with other apps on the same origin.
- Exports follow the shared contract in [`../paper/README.md`](../paper/README.md).
