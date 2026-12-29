# Design Principles & Architecture

**Examination Studio** is built to stay fast, dependable, and maintainable for years — even on low-end mobile devices, slow networks, or completely offline. Every technical decision in this repository follows these core principles.

---

## 1. Zero-Build, Single-File Longevity

- **Plain HTML, CSS, and classic JavaScript** — No frameworks, no bundlers, no transpilers, no `node_modules` required to run or edit any app.
- **One file per app** — Every studio (`edurank.html`, `bookrank.html`, `omr-grader.html`, `answerkey.html`, `revision.html`, `guide.html`) is self-contained and opens instantaneously from GitHub Pages, `localhost`, or a local filesystem double-click.
- **Why it matters:** Anyone can inspect, fix, fork, or archive a single HTML file ten years from now without fighting broken dependencies.

---

## 2. Offline-First & Dual-Mode Parity

Every feature is designed to work across two environments seamlessly:
- **Hosted HTTP(S) mode** (GitHub Pages / local server) — Progressive Web App ([`manifest.json`](../manifest.json) + [`sw.js`](../sw.js)) with instant cached startup and selective paper downloads.
- **Direct `file://` mode** — Service Workers and `fetch()` are skipped safely; users can import and export local `.json` files with zero server setup.

All links and asset paths are **strictly relative** so the entire suite works identically whether mounted at `/` or `/Examination/`.

---

## 3. One Backward-Compatible Data Contract

[`paper/`](../paper/) is the single source of truth shared across authoring, printing, CBT exams, OMR grading, answer keys, and revision decks.

- **Additive evolution only** — New fields may be added to paper JSONs; existing fields (`config.*`, `questions[].q`, `optA`–`optE`, `ans`, `sub`, `exp`) are never renamed or deleted.
- **Predictable structure** — Lowercase ASCII folder names ensure portability across case-sensitive hosts.
- **Automated integrity** — [`tools/check-papers.mjs`](../tools/check-papers.mjs) enforces schema validity, unique `bookletNo` across the entire repo, non-duplicate `paperCode` within a folder, and oversized-file warnings (`> 2 MB`).

---

## 4. Instant Loading with Safe Cache Coherence

With hundreds of papers totaling tens of megabytes, bulk-downloading everything on load is unacceptable. Instead, we use a three-tier loading pipeline:

1. **Instant Manifest (`< 5 ms`)** — [`shared/library.js`](../shared/library.js) reads the cached manifest from `localStorage` so the UI renders immediately.
2. **Tiny Revalidation (`~100 B`)** — A cache-busted, `no-store` check against `paper/index.meta.json` detects changes to `hash`, `generated`, or `count`.
3. **On-Demand Paper Fetch** — Individual exam JSONs are downloaded only when the user explicitly selects them.

### Cache Coherence Invariant
- `sw.js` serves `index.json` and `index.meta.json` **network-first** (falling back to cache only offline) so stale Service Worker responses can never poison `shared/library.js`.
- `shared/library.js` **only pairs a remote `meta` record with a manifest when `manifest.papers.length === meta.count`**, preventing silent permanent staleness.
- Apps subscribe via `onUpdate(freshManifest)` so background updates reflect in the UI without requiring a manual page reload.

---

## 5. Protect User Data Above All Else

Students rely on this suite to store months of test attempts, streaks, Elo ratings, and revision marks locally in the browser.

- **Strict storage namespaces** — Every app uses its own `localStorage` / IndexedDB prefix (`bookrank_*`, `revision_*`, `omr_*`, `answerkey_*`, `examination_*`).
- **Never break existing keys** — Upgrades must preserve existing user progress keys untouched.
- **Explicit, guarded destructive actions** — Data resets require clear double confirmation and never run automatically during upgrades.

---

## 6. Mobile-First, Responsive & Tactile UX

- **Phone-friendly modals & filters** — Library selectors use `100dvh` sheets with collapsible filters and single-line horizontal chip bars so papers remain visible and selectable on small screens.
- **Smooth, lightweight motion** — CSS transitions and SVG animations respect device performance without heavy libraries.
- **Subtle, muteable audio feedback** — Web Audio chimes enhance tactile feel while respecting the shared `examination_sfx` mute toggle.
- **Guided discoverability** — [`shared/tour.js`](../shared/tour.js) and [`guide/guide.html`](../guide/guide.html) provide interactive click-through walkthroughs inside every app.

---

## 7. Automated Quality Gates

Manual checklists fail at scale. The repository relies on lightweight zero-dependency Node scripts and GitHub Actions:
- **[`tools/build-manifest.mjs`](../tools/build-manifest.mjs)** — Produces deterministic, minified `paper/index.json` + `paper/index.meta.json` and skips writes when content is unchanged.
- **[`tools/check-papers.mjs`](../tools/check-papers.mjs)** — Blocks broken JSON, missing answers, and duplicate numbering on every push and PR.
- **[`tools/suggest-next.mjs`](../tools/suggest-next.mjs)** — Eliminates guesswork when assigning the next `bookletNo` and `omrNo` per series.

---

Ready to contribute? Continue to [`CONTRIBUTING.md`](../CONTRIBUTING.md).
