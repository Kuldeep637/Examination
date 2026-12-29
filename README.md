<div align="center">

# Examination Studio

**An offline-first suite for authoring, printing, taking, and grading Rajasthan competitive exam papers.**

[![Live Site](https://img.shields.io/badge/Live-GitHub%20Pages-0ea5e9?style=for-the-badge&logo=github)](https://kuldeep637.github.io/Examination/)
[![Check Paper Library](https://github.com/Kuldeep637/Examination/actions/workflows/check-papers.yml/badge.svg)](https://github.com/Kuldeep637/Examination/actions/workflows/check-papers.yml)
[![Build Paper Manifest](https://github.com/Kuldeep637/Examination/actions/workflows/manifest.yml/badge.svg)](https://github.com/Kuldeep637/Examination/actions/workflows/manifest.yml)
![Papers](https://img.shields.io/badge/Papers-395-f59e0b?style=flat-square)
![Questions](https://img.shields.io/badge/Questions-34%2C107-10b981?style=flat-square)
![Zero Build Step](https://img.shields.io/badge/Zero%20Build%20Step-HTML%20%2F%20CSS%20%2F%20JS-6366f1?style=flat-square)
![Offline First](https://img.shields.io/badge/PWA-Offline--First-14b8a6?style=flat-square)

[Launch Hub](https://kuldeep637.github.io/Examination/) · [Interactive Guides](guide/guide.html) · [Paper Contract](paper/README.md) · [Design Principles](docs/DESIGN_PRINCIPLES.md) · [Contributing](CONTRIBUTING.md)

</div>

---

## Overview

**Examination Studio** is a zero-build, single-file-app ecosystem hosted on GitHub Pages. Every app works both **online** (with instant stale-while-revalidate library loading) and **offline** (installable as a PWA or double-clicked directly from disk via `file://`).

All apps share one backward-compatible JSON contract under [`paper/`](paper/), currently hosting **395 verified papers** and **34,107 questions** across REET Mains, REET Pre, CET Graduate, VDO, Patwar, and 100 previous-year question (PYQ) papers.

---

## Suite of Apps

| App | Path | Purpose |
| --- | --- | --- |
| **Examination Hub** | [`index.html`](index.html) | Installable PWA launcher with live category browser, exact paper counts, quick-jump buttons, and shared SFX mute toggle. |
| **EduRank Studio** | [`edurank/edurank.html`](edurank/edurank.html) | CBT exam player & analytics — selective Online/Saved library tabs, study planner & countdown, spaced repetition, Elo tracking, PNG progress snapshot, and double-confirmed data reset. |
| **BookRank Studio** | [`bookrank/bookrank.html`](bookrank/bookrank.html) | Authoring & booklet printing studio — A4 / folded-booklet imposition, OMR sheets, offline Hindi/Sanskrit fonts (`FreeSans*.ttf`), series-aware `Next #` numbering, duplicate guard, and direct save to local repo. |
| **OMR Grader** | [`omr-grader/omr-grader.html`](omr-grader/omr-grader.html) | Fast bubble-sheet grading against any paper in the library with instant scoring breakdown. |
| **Answer Key Studio** | [`answerkey/answerkey.html`](answerkey/answerkey.html) | Printable answer key & result card generator synced directly with the paper library. |
| **Revision Decks** | [`revision/revision.html`](revision/revision.html) | Swipeable flashcard & revision deck builder generated from saved or online papers. |
| **Interactive Guides** | [`guide/guide.html`](guide/guide.html) | Step-by-step tutorials plus click-through spotlight tours (`?tour=1`) built into every app. |

---

## Paper Library (`395` Papers · `34,107` Questions · `40.26` MB)

All papers live under lowercase category folders inside [`paper/`](paper/). Display names, ordering, and sub-series groupings are defined in [`paper/folders.json`](paper/folders.json).

| Category | Folder | Papers | Questions | Size |
| --- | --- | ---: | ---: | ---: |
| REET Mains (L-1 General) | `paper/reet-mains-l1-general/` | 105 | 7,345 | 12.50 MB |
| REET Mains (L-1 Sanskrit) | `paper/reet-mains-l1-sanskrit/` | 10 | 495 | 0.56 MB |
| REET Mains (L-2 Sanskrit) | `paper/reet-mains-l2-sanskrit/` | 16 | 935 | 1.06 MB |
| REET Mains (L-2 English) | `paper/reet-mains-l2-english/` | 16 | 1,040 | 0.86 MB |
| REET Pre (Level-1) | `paper/reet-pre-l1/` | 25 | 1,680 | 1.70 MB |
| REET Pre (L-2 Science & Maths) | `paper/reet-pre-l2-science-maths/` | 25 | 1,705 | 1.70 MB |
| REET Pre (L-2 Social Science) | `paper/reet-pre-l2-social-science/` | 24 | 1,660 | 1.77 MB |
| CET Graduate Level | `paper/cet-graduate/` | 30 | 2,285 | 2.56 MB |
| VDO (Gram Vikas Adhikari) | `paper/vdo/` | 20 | 1,592 | 1.54 MB |
| Rajasthan Patwar | `paper/patwar/` | 24 | 1,765 | 1.90 MB |
| Old Examination Papers (PYQ) | `paper/old-examination/` | 100 | 13,605 | 14.11 MB |
| **Total** | | **395** | **34,107** | **40.26 MB** |

> Reserved placeholders ready for future additions: `paper/cet-12th/` and `paper/reet-pre/`.

---

## Repository Structure

```text
.
├── index.html                  # Examination Hub (PWA launcher)
├── manifest.json               # Web App Manifest for "Add to Home Screen"
├── sw.js                       # Offline-first Service Worker (HTTP/HTTPS only)
├── paper/                      # Shared JSON contract (395 papers, 34,107 Qs)
│   ├── folders.json            # Category labels, ordering & sub-series rules
│   ├── index.json              # Auto-generated minified manifest (do not edit)
│   ├── index.meta.json         # Tiny ~89-byte hash/count meta for instant SWR
│   └── <category>/             # Lowercase exam folders
├── edurank/edurank.html        # EduRank Studio (CBT reader & analytics)
├── bookrank/                   # BookRank Studio (author & booklet printer)
│   ├── bookrank.html
│   └── fonts/                  # Offline FreeSans / FreeSansBold Devanagari fonts
├── omr-grader/omr-grader.html  # OMR Scanner / Grader
├── answerkey/answerkey.html    # Answer Key & Result Card Generator
├── revision/revision.html      # Flashcard & Revision Deck Builder
├── guide/guide.html            # Tutorials hub & tour launcher
├── shared/
│   ├── library.js              # Shared localStorage SWR manifest loader
│   └── tour.js                 # Click-through spotlight tour engine
├── tools/
│   ├── build-manifest.mjs      # Generates paper/index.json + index.meta.json
│   ├── check-papers.mjs        # Validates schema, answers, duplicates & sizes
│   └── suggest-next.mjs        # Prints next free bookletNo / omrNo per series
├── docs/                       # Architecture plan & cloud account design
└── .github/workflows/          # Automated manifest rebuild & paper QA checks
```

---

## Quick Start

### Run Locally (Recommended)

No `npm install` or bundler is required. Serve the repository root over HTTP:

```bash
node tools/build-manifest.mjs paper
python3 -m http.server 8000
```

Then open:
- **Hub:** `http://localhost:8000/`
- **EduRank:** `http://localhost:8000/edurank/edurank.html`
- **BookRank:** `http://localhost:8000/bookrank/bookrank.html`

### Run Offline (`file://`)

Every app is a self-contained HTML file — double-click any app (`edurank.html`, `bookrank.html`, `omr-grader.html`, `answerkey.html`, or `revision.html`) directly to work completely offline using local file import.

---

## Tooling & Automation

| Command | Description |
| --- | --- |
| `node tools/build-manifest.mjs paper` | Rebuilds minified `paper/index.json` and `paper/index.meta.json` (skips writes when the content hash is unchanged). |
| `node tools/check-papers.mjs paper` | Validates JSON syntax, required fields (`q`, options, `ans`), duplicate `bookletNo` globally, duplicate `paperCode` per folder, and oversized files (`> 2 MB` warning). |
| `node tools/suggest-next.mjs paper` | Prints the next free `bookletNo` and `omrNo` for each paper series. |

### GitHub Actions

- **[`check-papers.yml`](.github/workflows/check-papers.yml)** — Runs `check-papers.mjs` automatically on every push or PR touching `paper/` or `tools/check-papers.mjs`.
- **[`manifest.yml`](.github/workflows/manifest.yml)** — Rebuilds and commits `paper/index.json` and `paper/index.meta.json` whenever papers change on `main`.

---

## Fast Paper Loading

Instead of downloading hundreds of JSON files up front:
1. Apps load the tiny ~89-byte [`paper/index.meta.json`](paper/index.meta.json) via [`shared/library.js`](shared/library.js).
2. If the hash matches the `localStorage` cache, the full paper list renders **instantly** (0 KB extra transfer).
3. When the hash changes, only the minified [`paper/index.json`](paper/index.json) (~127 KB for 395 papers) is refreshed in the background.
4. Individual paper JSONs are fetched **on demand** only when a user selects them.

---

## Design Principles & Contributing

See [`docs/DESIGN_PRINCIPLES.md`](docs/DESIGN_PRINCIPLES.md) and [`CONTRIBUTING.md`](CONTRIBUTING.md) for the full builder guide:

- **Relative links only** — safe on GitHub Pages subpaths, `localhost`, and `file://`.
- **Plain HTML/CSS/JS** with classic `<script>` tags (no ES modules, no build step).
- **Backward-compatible `paper/` contract** — only add fields; never rename or remove existing keys.
- **Isolated storage prefixes** — never rename or delete existing `localStorage` / IndexedDB keys so user progress survives upgrades.
- **Lowercase folder names** — GitHub Pages is case-sensitive.

Before opening a pull request after adding papers or editing apps:
```bash
node tools/build-manifest.mjs paper
node tools/check-papers.mjs paper
```

---

<div align="center">
  Built for fast, distraction-free exam preparation · Deployed on GitHub Pages
</div>
