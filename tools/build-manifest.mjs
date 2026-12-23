#!/usr/bin/env node
// Builds paper/index.json — the list EduRank & BookRank read on GitHub Pages.
// Run locally:  node tools/build-manifest.mjs            (uses ./paper)
//               node tools/build-manifest.mjs "My Papers" (other folder)
// The GitHub Action in .github/workflows/manifest.yml runs this on every upload.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const root = process.argv[2] || 'paper';
const outPath = join(root, 'index.json');
const foldersPath = join(root, 'folders.json');
const SKIP_NAMES = new Set(['index.json', 'folders.json']);

// Same fingerprint the app uses, so unchanged papers are never downloaded again.
const hash = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36) + ':' + t.length; };
const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e =>
  e.name.startsWith('.') ? [] : e.isDirectory() ? walk(join(d, e.name)) : (/\.json$/i.test(e.name) && !SKIP_NAMES.has(e.name.toLowerCase()) ? [join(d, e.name)] : []));

// Derive a clean sub-series code for grouping & series-aware booklet numbering.
function detectSeries(relPath, code) {
  const c = String(code || '').toUpperCase();
  const base = relPath.split('/').pop().toUpperCase();
  const mSk = (base || c).match(/^(SK[12]-[TSM])\d+/);
  if (mSk) return mSk[1];
  if (/^PYQ\d+/.test(base) || /^PYQ\d+/.test(c)) return 'PYQ';
  const m1 = base.match(/^([TSM])\d+-/);
  if (m1) return m1[1];
  const m2 = c.match(/^([A-Z]+)\d+/);
  return m2 ? m2[1] : relPath.split('/')[0] || 'OTHER';
}

let folders = {};
if (existsSync(foldersPath)) {
  try {
    folders = JSON.parse(readFileSync(foldersPath, 'utf8'));
  } catch (e) {
    console.warn(`Warning: could not parse ${foldersPath}: ${e.message}`);
  }
}

const papers = [], problems = [];
for (const file of walk(root).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))) {
  let text = readFileSync(file, 'utf8'); if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
  try {
    const j = JSON.parse(text); if (j && j.schema) continue;               // skip backup files
    const qs = Array.isArray(j) ? j : j.questions; if (!Array.isArray(qs)) throw new Error('no "questions" list');
    const c = (!Array.isArray(j) && j.config) || {};
    const relPath = relative(root, file).split(sep).join('/');
    const code = c.paperCode || '';
    papers.push({
      path: relPath,
      title: c.examTitle || c.title || '',
      bookletNo: c.bookletNo ? String(c.bookletNo) : '',
      code,
      series: detectSeries(relPath, code),
      questions: qs.length,
      hash: hash(text),
      size: Buffer.byteLength(text)
    });
  } catch (e) { problems.push(`${file}: ${e.message}`); }
}

// Compare content without the volatile `generated` timestamp to prevent no-op commit conflicts.
const nextBody = { version: 3, count: papers.length, folders, papers };
let unchanged = false;
if (existsSync(outPath)) {
  try {
    const prev = JSON.parse(readFileSync(outPath, 'utf8'));
    const prevBody = { version: prev.version, count: prev.count, folders: prev.folders || {}, papers: prev.papers || [] };
    if (JSON.stringify(prevBody) === JSON.stringify(nextBody)) unchanged = true;
  } catch (_) {}
}

if (unchanged) {
  console.log(`paper/index.json unchanged (${papers.length} papers) — skipped write to avoid commit conflicts`);
} else {
  const payload = { version: 3, generated: new Date().toISOString(), count: papers.length, folders, papers };
  writeFileSync(outPath, JSON.stringify(payload, null, 1) + '\n');
  console.log(`paper/index.json written: ${papers.length} papers (version 3)`);
}
if (problems.length) { console.warn(`\n${problems.length} file(s) skipped (fix these):`); problems.forEach(p => console.warn('  - ' + p)); }
