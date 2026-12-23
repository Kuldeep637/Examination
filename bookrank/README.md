# BookRank Studio (`bookrank/`)

**Role:** Author + printer — creates and edits papers, prints them in booklet style (A4 / folded booklet, answer key, OMR sheet), and exports paper `.json` files compatible with `../paper/`.

- Entry point: `bookrank.html` (copied from `exam_booklet_omr_studio.html`).
- Works both offline (double-click `bookrank.html`) and over HTTP (`http://localhost:8000/bookrank/bookrank.html` or GitHub Pages).
- Exports papers matching the contract documented in `../paper/README.md`.
- Storage prefix: keep any new keys prefixed with `bookrank_*` so they never collide with EduRank or other apps on the same GitHub Pages origin.
- Tip: if adding local Hindi font files for offline printing, place them under `bookrank/fonts/`.
