#!/usr/bin/env node
// Verifies an activity log exported from Infera Agent Web (Settings → Activity log → Export CSV):
// every entry is checked against its SHA-256 fingerprint and the one before it, so an entry that
// was edited, removed or reordered after it was recorded is reported.
//   node scripts/verify-activity.mjs infera-activity-2026-12-30.csv
// Exit code 0 = intact, 1 = changed, 2 = cannot read the file.
import fs from 'node:fs';
import { verify } from '../extension/lib/chain.js';

/** RFC 4180 CSV: quoted fields, doubled quotes, line breaks inside quotes. */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let f = '';
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { f += '"'; i++; } else if (c === '"') q = false; else f += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows;
}

const file = process.argv[2];
let text;
try { text = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''); } catch (e) { console.error(`Cannot read ${file || '(no file given)'}: ${e.message}`); process.exit(2); }
const [head, ...lines] = parseCsv(text);
const col = Object.fromEntries((head || []).map((h, i) => [h.trim(), i]));
if (!('hash' in col) || !('time' in col)) { console.error('Not an Infera Agent Web activity export with fingerprints (version 2.9 or later).'); process.exit(2); }
const rows = lines.filter((l) => l.length > 1).map((l) => {
  const g = (k) => l[col[k]] ?? '';
  return { at: Date.parse(g('time')), task: g('task'), kind: g('kind'), action: g('action'), site: g('site'), result: g('result'), detail: g('detail'), seq: g('seq'), prev: g('prev'), hash: g('hash') };
});
const v = await verify(rows);
if (v.ok) {
  console.log(`Intact: ${v.checked} entries (#${v.from}–#${v.to}) unchanged, none missing.${v.unsealed ? ` ${v.unsealed} older entries were recorded before verification existed.` : ''}`);
  process.exit(0);
}
const why = { changed: `entry #${v.brokenAt} was changed after it was recorded`, missing: `entries are missing at #${v.brokenAt}`, order: `entries were reordered at #${v.brokenAt}` }[v.reason];
console.log(`NOT intact: ${why}. Entries up to #${v.to ?? '-'} check out.`);
process.exit(1);
