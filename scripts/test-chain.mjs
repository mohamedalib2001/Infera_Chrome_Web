// Unit test of the activity log's hash chain (extension/lib/chain.js) and the CSV verifier.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { seal, verify } from '../extension/lib/chain.js';

const rows = await seal([
  { at: 1798625702120, task: 'Invoices', kind: 'tool', action: 'navigate', site: 'portal.example.com', result: 'ok' },
  { at: 1798625703120, task: 'Invoices', kind: 'tool', action: 'type', detail: 'quote " comma , line\nbreak, عربي' },
  { at: 1798625704120, task: 'Invoices', kind: 'approval', action: 'download', result: 'once' },
], null);
assert.deepEqual(await verify(rows), { ok: true, checked: 3, unsealed: 0, from: 1, to: 3 });
assert.equal((await verify(rows.map((r, i) => (i === 1 ? { ...r, detail: 'edited' } : r)))).reason, 'changed');
assert.deepEqual(await verify([rows[0], rows[2]]), { ok: false, checked: 1, unsealed: 0, from: 1, to: 1, brokenAt: 2, reason: 'missing' });
assert.equal((await verify([rows[1], rows[0], rows[2]])).ok, false);
assert.equal((await verify(rows.slice(1))).ok, true, 'oldest entries trimmed: still intact');
assert.equal((await verify([{ at: 0, task: 'before 2.9' }, ...rows])).unsealed, 1);
const more = await seal([{ at: 1798625705120, task: 'Next' }], { seq: 3, hash: rows[2].hash });
assert.equal(more[0].seq, 4);
assert.equal((await verify([...rows, ...more])).ok, true, 'the chain goes on after a clear');

// The CSV verifier, on a file shaped like the extension's export.
const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
const csv = (rs) => `\uFEFF${['time,task,kind,action,site,result,detail,seq,prev,hash', ...rs.map((r) => [new Date(r.at).toISOString(), r.task, r.kind, r.action, r.site, r.result, r.detail, r.seq, r.prev, r.hash].map(esc).join(','))].join('\n')}`;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'chain-'));
const verifier = path.join(path.dirname(fileURLToPath(import.meta.url)), 'verify-activity.mjs');
const run = (rs) => { const f = path.join(dir, 'a.csv'); fs.writeFileSync(f, csv(rs)); try { return { code: 0, out: execFileSync('node', [verifier, f], { encoding: 'utf8' }) }; } catch (e) { return { code: e.status, out: e.stdout }; } };
assert.match(run(rows).out, /^Intact: 3 entries/);
const bad = run(rows.map((r, i) => (i === 2 ? { ...r, result: 'always' } : r)));
assert.equal(bad.code, 1);
assert.match(bad.out, /entry #3 was changed/);
console.log('activity chain test: OK');
