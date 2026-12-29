#!/usr/bin/env node
// Prints the next free bookletNo and omrNo per paper series by scanning paper/.
// Usage: node tools/suggest-next.mjs [paper] [series]
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const root = process.argv[2] || 'paper';
const filter = (process.argv[3] || '').toUpperCase();
const SKIP = new Set(['index.json', 'index.meta.json', 'folders.json']);

const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e =>
  e.name.startsWith('.') ? [] :
  e.isDirectory() ? walk(join(d, e.name)) :
  (/\.json$/i.test(e.name) && !SKIP.has(e.name.toLowerCase()) ? [join(d, e.name)] : [])
);

function detectSeries(rel, code) {
  const base = rel.split('/').pop().toUpperCase();
  const c = String(code || '').toUpperCase();
  let m = base.match(/^(SK[12]-[TSM]|EN[12]-[TSM])\d+/);
  if (m) return m[1];
  m = base.match(/^(RPL2MS[TSM]|RPL2SS[TSM]|RPL1[TSM]|VDO[TSM]|PTW[TSM]|CG[TSM])\d+/);
  if (m) return m[1];
  if (/^PYQ\d+/.test(base) || /^PYQ\d+/.test(c)) return 'PYQ';
  m = base.match(/^([TSM])\d+-/);
  if (m) return m[1];
  m = c.match(/^([A-Z]+)\d+/);
  return m ? m[1] : 'OTHER';
}

const bySeries = new Map();
const usedBooklet = new Set();
const usedOmr = new Set();

for (const file of walk(root)) {
  let text = readFileSync(file, 'utf8');
  if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
  try {
    const j = JSON.parse(text);
    if (j && !Array.isArray(j) && j.schema) continue;
    const c = (!Array.isArray(j) && j.config) || {};
    const rel = relative(root, file).split(sep).join('/');
    const ser = detectSeries(rel, c.paperCode);
    const bn = Number(String(c.bookletNo || '').replace(/\D/g, '')) || 0;
    const omr = Number(String(c.omrNo || '').replace(/\D/g, '')) || 0;
    if (bn) usedBooklet.add(bn);
    if (omr) usedOmr.add(omr);
    if (!bySeries.has(ser)) bySeries.set(ser, { count: 0, maxBn: 0, maxOmr: 0 });
    const entry = bySeries.get(ser);
    entry.count++;
    if (bn > entry.maxBn) entry.maxBn = bn;
    if (omr > entry.maxOmr) entry.maxOmr = omr;
  } catch (_) {}
}

// Include PYQ default slot start if empty
if (!bySeries.has('PYQ')) bySeries.set('PYQ', { count: 0, maxBn: 2026000, maxOmr: 8496000 });

const nextFree = (start, used) => {
  let n = start;
  while (used.has(n)) n++;
  return n;
};

console.log('Series     | Count | Last Booklet | Next Booklet | Last OMR | Next OMR');
console.log('-----------+-------+--------------+--------------+----------+---------');
for (const [ser, info] of [...bySeries.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
  if (filter && ser !== filter) continue;
  const nBn = info.maxBn ? nextFree(info.maxBn + 1, usedBooklet) : '-';
  const nOmr = info.maxOmr ? nextFree(info.maxOmr + 1, usedOmr) : '-';
  console.log(
    `${ser.padEnd(10)} | ${String(info.count).padStart(5)} | ${String(info.maxBn || '-').padStart(12)} | ${String(nBn).padStart(12)} | ${String(info.maxOmr || '-').padStart(8)} | ${String(nOmr).padStart(8)}`
  );
}
