# EduRank Studio (`edurank/`)

**Role:** Reader — loads papers from `../paper/` for CBT exams, practice, spaced repetition, and analytics.

- Entry point: `edurank.html` (copied from `EduRank_Studio_v3.html`).
- Works both offline (double-click `edurank.html`) and over HTTP (`http://localhost:8000/edurank/edurank.html` or GitHub Pages).
- Reads `../paper/index.json` when served over HTTP so only new/changed papers are downloaded on sync.
- Storage prefix: uses its own `localStorage` keys (`edr_*` / existing `STORAGE_KEY`) and IndexedDB — never rename or delete existing keys so user progress survives upgrades.
