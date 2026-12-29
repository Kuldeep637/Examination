# EduRank Studio (`edurank/`)

**Role:** CBT reader & analytics engine — loads papers from [`../paper/`](../paper/) for timed exams, practice, spaced repetition, and progress tracking.

## Key Features
- **Saved vs. Online Library** — Browse the full catalog instantly via `../shared/library.js` SWR caching and download only the papers you choose, with storage manager and update badges.
- **Smart Study Planner** — Exam countdown, daily targets, and automatic recommendation of the next unattempted paper in a series.
- **Shareable Progress Snapshot** — Export a clean PNG summary card of score, streak, Elo, and weak subjects.
- **Cross-App Deep Links** — Jump straight from any paper into BookRank (`📘 BookRank`) for printing or editing.
- **Reset User Data** — Double-confirmed option to clear user progress and start fresh.
- **Interactive Tour** — Click-through spotlight tour accessible via `? Tour` or `?tour=1`.

## Usage
- Entry point: [`edurank.html`](edurank.html)
- Works both **offline** (double-click `edurank.html`) and **over HTTP** (`http://localhost:8000/edurank/edurank.html` or GitHub Pages).
- Storage prefix: uses its existing `localStorage` keys (`edr_*` / `STORAGE_KEY`) and IndexedDB — **never rename or delete existing keys** so user progress survives upgrades.
