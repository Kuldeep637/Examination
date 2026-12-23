#!/usr/bin/env node
// Builds paper/index.json — the list EduRank Studio reads on GitHub Pages.
// Run locally:  node tools/build-manifest.mjs            (uses ./paper)
//               node tools/build-manifest.mjs "My Papers" (other folder)
// The GitHub Action in .github/workflows/manifest.yml runs this for you on every upload.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const root = process.argv[2] || 'paper';
// Same fingerprint the app uses, so unchanged papers are never downloaded again.
const hash = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36) + ':' + t.length; };
const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e =>
  e.name.startsWith('.') ? [] : e.isDirectory() ? walk(join(d, e.name)) : (/\.json$/i.test(e.name) && e.name !== 'index.json' ? [join(d, e.name)] : []));

const papers = [], problems = [];
for (const file of walk(root).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))) {
  let text = readFileSync(file, 'utf8'); if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
  try {
    const j = JSON.parse(text); if (j && j.schema) continue;               // skip backup files
    const qs = Array.isArray(j) ? j : j.questions; if (!Array.isArray(qs)) throw new Error('no "questions" list');
    const c = (!Array.isArray(j) && j.config) || {};
    papers.push({ path: relative(root, file).split(sep).join('/'), title: c.examTitle || c.title || '', bookletNo: c.bookletNo ? String(c.bookletNo) : '', code: c.paperCode || '', questions: qs.length, hash: hash(text), size: Buffer.byteLength(text) });
  } catch (e) { problems.push(`${file}: ${e.message}`); }
}
writeFileSync(join(root, 'index.json'), JSON.stringify({ version: 2, generated: new Date().toISOString(), count: papers.length, papers }, null, 1) + '\n');
console.log(`paper/index.json written: ${papers.length} papers`);
if (problems.length) { console.warn(`\n${problems.length} file(s) skipped (fix these):`); problems.forEach(p => console.warn('  - ' + p)); }
