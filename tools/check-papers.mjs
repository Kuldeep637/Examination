#!/usr/bin/env node
// Validates all paper JSON files under paper/ (or a custom directory).
// Usage: node tools/check-papers.mjs [paper]
// Writes a Markdown summary to $GITHUB_STEP_SUMMARY when run in GitHub Actions.
import { appendFileSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';

const root = process.argv[2] || 'paper';
const SKIP_NAMES = new Set(['index.json', 'index.meta.json', 'folders.json']);
const MAX_BYTES = 2 * 1024 * 1024; // 2 MB warning threshold

const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e =>
  e.name.startsWith('.') ? [] :
  e.isDirectory() ? walk(join(d, e.name)) :
  (/\.json$/i.test(e.name) && !SKIP_NAMES.has(e.name.toLowerCase()) ? [join(d, e.name)] : [])
);

function detectSeriesInfo(relPath, code) {
  const base = relPath.split('/').pop().toUpperCase();
  const c = String(code || '').toUpperCase();
  let m = base.match(/^(SK[12]-[TSM]|EN[12]-[TSM])(\d+)-/);
  if (m) return { series: m[1], num: Number(m[2]) };
  m = base.match(/^(RPL2MS[TSM]|RPL2SS[TSM]|RPL1[TSM]|VDO[TSM]|PTW[TSM]|CG[TSM])(\d+)-/);
  if (m) return { series: m[1], num: Number(m[2]) };
  m = base.match(/^(PYQ)(\d+)-/);
  if (m) return { series: m[1], num: Number(m[2]) };
  m = base.match(/^([TSM])(\d+)-/);
  if (m) return { series: m[1], num: Number(m[2]) };
  m = c.match(/^([A-Z]+)(\d+)$/);
  if (m) return { series: m[1], num: Number(m[2]) };
  return { series: relPath.split('/')[0] || 'OTHER', num: null };
}

const files = walk(root).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
const errors = [];
const warnings = [];
const bookletMap = new Map();       // bookletNo -> [relPath...]
const folderCodeMap = new Map();    // folder|paperCode -> [relPath...]
const seriesNums = new Map();       // series -> Set<num>
let totalQuestions = 0;
let validPapers = 0;

for (const file of files) {
  const rel = relative(root, file).split(sep).join('/');
  const folder = dirname(rel);
  const size = statSync(file).size;
  if (size > MAX_BYTES) {
    warnings.push(`${rel}: file size ${(size / 1048576).toFixed(2)} MB exceeds 2 MB`);
  }

  let text = readFileSync(file, 'utf8');
  if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);

  let data;
  try {
    data = JSON.parse(text);
  } catch (e) {
    errors.push(`${rel}: invalid JSON (${e.message})`);
    continue;
  }

  if (data && !Array.isArray(data) && data.schema) {
    warnings.push(`${rel}: backup file (has top-level "schema") — skipped`);
    continue;
  }

  const qs = Array.isArray(data) ? data : data.questions;
  if (!Array.isArray(qs)) {
    errors.push(`${rel}: missing "questions" array`);
    continue;
  }

  validPapers++;
  totalQuestions += qs.length;
  const cfg = (!Array.isArray(data) && data.config) || {};

  // Check bookletNo uniqueness across the whole repo
  const bn = cfg.bookletNo != null ? String(cfg.bookletNo).trim() : '';
  if (!bn) {
    warnings.push(`${rel}: missing config.bookletNo`);
  } else {
    if (!bookletMap.has(bn)) bookletMap.set(bn, []);
    bookletMap.get(bn).push(rel);
  }

  // Check paperCode uniqueness within each folder
  const code = cfg.paperCode != null ? String(cfg.paperCode).trim().toUpperCase() : '';
  if (code) {
    const key = `${folder}|${code}`;
    if (!folderCodeMap.has(key)) folderCodeMap.set(key, []);
    folderCodeMap.get(key).push(rel);
  }

  // Track sequential slot numbers
  const sInfo = detectSeriesInfo(rel, code);
  if (sInfo.num !== null && Number.isFinite(sInfo.num)) {
    if (!seriesNums.has(sInfo.series)) seriesNums.set(sInfo.series, new Set());
    seriesNums.get(sInfo.series).add(sInfo.num);
  }

  // Validate individual questions
  let missingQ = 0, missingAns = 0, missingOpts = 0;
  for (const q of qs) {
    if (!q || typeof q !== 'object') { missingQ++; continue; }
    if (!String(q.q || q.question || '').trim()) missingQ++;
    const ans = String(q.ans || q.answer || '').trim().toUpperCase();
    if (!ans || !/^[A-E]$/.test(ans)) missingAns++;
    const opts = [q.optA, q.optB, q.optC, q.optD].filter(x => x != null && String(x).trim() !== '');
    if (opts.length < 2 && !Array.isArray(q.options)) missingOpts++;
  }
  if (missingQ) errors.push(`${rel}: ${missingQ} question(s) missing text`);
  if (missingAns) errors.push(`${rel}: ${missingAns} question(s) missing valid ans (A–E)`);
  if (missingOpts) warnings.push(`${rel}: ${missingOpts} question(s) have fewer than 2 options`);
}

for (const [bn, list] of bookletMap) {
  if (list.length > 1) errors.push(`Duplicate bookletNo "${bn}": ${list.join(', ')}`);
}
for (const [key, list] of folderCodeMap) {
  if (list.length > 1) {
    const [folder, code] = key.split('|');
    warnings.push(`Duplicate paperCode "${code}" in ${folder}/: ${list.join(', ')}`);
  }
}

// Detect missing sequential slots per series
const missingSlots = [];
for (const [series, set] of [...seriesNums.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
  const nums = [...set].sort((a, b) => a - b);
  if (!nums.length) continue;
  const max = nums[nums.length - 1];
  const gaps = [];
  for (let n = 1; n <= max; n++) {
    if (!set.has(n)) gaps.push(n);
  }
  if (gaps.length) {
    const fmt = n => `${series}-${String(n).padStart(2, '0')}`;
    missingSlots.push({ series, gaps: gaps.map(fmt) });
  }
}

// Console report
console.log(`Checked ${validPapers} paper(s), ${totalQuestions} total questions under ${root}/`);
if (missingSlots.length) {
  console.log('\nMissing sequential slots:');
  for (const ms of missingSlots) console.log(`  - ${ms.series}: ${ms.gaps.join(', ')}`);
}
if (warnings.length) {
  console.warn(`\nWarnings (${warnings.length}):`);
  for (const w of warnings) console.warn(`  ⚠ ${w}`);
}
if (errors.length) {
  console.error(`\nErrors (${errors.length}):`);
  for (const e of errors) console.error(`  ✖ ${e}`);
} else {
  console.log('\n✓ All paper checks passed with 0 errors.');
}

// GitHub Actions step summary
if (process.env.GITHUB_STEP_SUMMARY) {
  const lines = [
    `## Paper Library Validation Report`,
    ``,
    `- **Papers checked:** ${validPapers}`,
    `- **Total questions:** ${totalQuestions}`,
    `- **Errors:** ${errors.length}`,
    `- **Warnings:** ${warnings.length}`,
  ];
  if (missingSlots.length) {
    lines.push(``, `### Missing sequential slots`);
    for (const ms of missingSlots) lines.push(`- **${ms.series}:** ${ms.gaps.join(', ')}`);
  }
  if (errors.length) {
    lines.push(``, `### Errors`);
    for (const e of errors.slice(0, 50)) lines.push(`- ${e}`);
  }
  if (warnings.length) {
    lines.push(``, `### Warnings`);
    for (const w of warnings.slice(0, 50)) lines.push(`- ${w}`);
  }
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join('\n') + '\n');
}

process.exit(errors.length ? 1 : 0);
