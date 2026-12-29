#!/usr/bin/env node
// Builds paper/index.json (minified) + paper/index.meta.json (~120 bytes)
// so EduRank, BookRank, and all tools load paper lists instantaneously via SWR.
// Run locally:  node tools/build-manifest.mjs            (uses ./paper)
//               node tools/build-manifest.mjs "My Papers" (other folder)
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const root = process.argv[2] || 'paper';
const outPath = join(root, 'index.json');
const metaPath = join(root, 'index.meta.json');
const foldersPath = join(root, 'folders.json');
const SKIP_NAMES = new Set(['index.json', 'index.meta.json', 'folders.json']);

// Same fingerprint the app uses, so unchanged papers are never downloaded again.
const hash = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36) + ':' + t.length; };
const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e =>
  e.name.startsWith('.') ? [] : e.isDirectory() ? walk(join(d, e.name)) : (/\.json$/i.test(e.name) && !SKIP_NAMES.has(e.name.toLowerCase()) ? [join(d, e.name)] : []));

// Derive a clean sub-series code for grouping & series-aware booklet numbering.
function detectSeries(relPath, code) {
  const c = String(code || '').toUpperCase();
  const base = relPath.split('/').pop().toUpperCase();
  let m = (base || c).match(/^(SK[12]-[TSM]|EN[12]-[TSM])\d+/);
  if (m) return m[1];
  m = base.match(/^(RPL2MS[TSM]|RPL2SS[TSM]|RPL1[TSM]|VDO[TSM]|PTW[TSM]|CG[TSM])\d+/);
  if (m) return m[1];
  if (/^PYQ\d+/.test(base) || /^PYQ\d+/.test(c)) return 'PYQ';
  m = base.match(/^([TSM])\d+-/);
  if (m) return m[1];
  m = c.match(/^([A-Z]+)\d+/);
  return m ? m[1] : relPath.split('/')[0] || 'OTHER';
}

let folders = {};
if (existsSync(foldersPath)) {
  try { folders = JSON.parse(readFileSync(foldersPath, 'utf8')); }
  catch (e) { console.warn(`Warning: could not parse ${foldersPath}: ${e.message}`); }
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
const contentHash = hash(JSON.stringify(nextBody));
let unchanged = false;
if (existsSync(outPath) && existsSync(metaPath)) {
  try {
    const prevMeta = JSON.parse(readFileSync(metaPath, 'utf8'));
    if (prevMeta && prevMeta.hash === contentHash && prevMeta.count === papers.length) unchanged = true;
  } catch (_) {}
}

if (unchanged) {
  console.log(`paper/index.json unchanged (${papers.length} papers) — skipped write to avoid commit conflicts`);
} else {
  const generated = new Date().toISOString();
  const payload = { version: 3, generated, count: papers.length, folders, papers };
  const minJson = JSON.stringify(payload) + '\n';
  writeFileSync(outPath, minJson);
  const meta = { version: 3, generated, count: papers.length, hash: contentHash };
  writeFileSync(metaPath, JSON.stringify(meta) + '\n');
  console.log(`paper/index.json (minified, ${Buffer.byteLength(minJson)} bytes) + index.meta.json written: ${papers.length} papers`);
}
if (problems.length) { console.warn(`\n${problems.length} file(s) skipped (fix these):`); problems.forEach(p => console.warn('  - ' + p)); }
