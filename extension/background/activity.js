// The activity log: what the agent did, where and when, kept in this browser (the last 5,000
// entries) and exportable as CSV from Settings — for the person's own audit, or their company's.
// Writes are batched so a busy task does not hammer storage. Where the organization's IT admin
// sets the auditUrl policy, new entries are also sent there; they wait in the browser (up to
// 5,000) while the endpoint is unreachable and go with the next batch.
import { getLocal, setLocal, getManagedPolicy } from './storage.js';
import { STORAGE_KEYS } from './constants.js';
import { seal, verify } from '../lib/chain.js';

const KEY = 'activityLog';
const OUTBOX = 'activityOutbox';
const HEAD = 'activityHead'; // {seq, hash} of the newest entry: the chain goes on after a clear
const MAX = 5000;
const BATCH = 500;
let pending = [];
let timer = null;
let sending = null;

export function logActivity(e) {
  pending.push({ at: Date.now(), ...e });
  clearTimeout(timer);
  timer = setTimeout(flush, 800);
}

// One write at a time, so two flushes never take the same sequence number.
let writing = Promise.resolve();
export function flush() {
  writing = writing.then(write, write);
  return writing;
}

async function write() {
  if (pending.length) {
    const raw = pending;
    pending = [];
    const add = await seal(raw, await getLocal(HEAD, null));
    await setLocal(HEAD, { seq: add.at(-1).seq, hash: add.at(-1).hash });
    const all = await getLocal(KEY, []);
    await setLocal(KEY, [...all, ...add].slice(-MAX));
    if (auditTarget(await getManagedPolicy())) {
      const out = await getLocal(OUTBOX, []);
      await setLocal(OUTBOX, [...out, ...add].slice(-MAX));
    }
  }
  await sendAudit();
}

/** The endpoint entries go to: https, or http on this machine (for testing). */
export function auditTarget(policy) {
  try {
    const u = new URL(String(policy?.auditUrl || ''));
    if (u.protocol === 'https:' || (u.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(u.hostname))) return u.href;
  } catch { /* not a URL */ }
  return '';
}

/** Sends what waits in the outbox, oldest first; stops at the first failure and keeps the rest. */
export function sendAudit() {
  sending ||= (async () => {
    try {
      const url = auditTarget(await getManagedPolicy());
      if (!url) return { sent: 0, waiting: (await getLocal(OUTBOX, [])).length };
      let sent = 0;
      const auth = await getLocal(STORAGE_KEYS.AUTH, null);
      for (;;) {
        const out = await getLocal(OUTBOX, []);
        if (!out.length) return { sent, waiting: 0 };
        const rows = out.slice(0, BATCH);
        try {
          const r = await fetch(url, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ source: 'infera-agent-web', version: chrome.runtime.getManifest().version, extensionId: chrome.runtime.id, user: auth?.account?.email || '', rows: rows.map((x) => ({ ...x, time: new Date(x.at).toISOString() })) }),
            signal: AbortSignal.timeout(15_000),
          });
          if (!r.ok) return { sent, waiting: out.length, error: `HTTP ${r.status}` };
        } catch (e) {
          return { sent, waiting: out.length, error: e.message };
        }
        const now = await getLocal(OUTBOX, []);
        await setLocal(OUTBOX, now.slice(rows.length));
        sent += rows.length;
      }
    } finally {
      sending = null;
    }
  })();
  return sending;
}

export async function listActivity() {
  await flush();
  return getLocal(KEY, []);
}

/** Clears this browser's copy; entries still waiting for the company's endpoint are kept. */
export async function clearActivity() {
  await flush();
  await setLocal(KEY, []);
}

/** Checks the hash chain of the log kept in this browser. */
export async function verifyActivity() {
  return verify(await listActivity());
}

/** CSV with a byte-order mark so Excel opens Arabic correctly; seq, prev and hash let anyone verify it. */
export function activityCsv(rows) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const head = ['time', 'task', 'kind', 'action', 'site', 'result', 'detail', 'seq', 'prev', 'hash'];
  return `﻿${[head.join(','), ...rows.map((r) => [new Date(r.at).toISOString(), r.task, r.kind, r.action, r.site, r.result, r.detail, r.seq, r.prev, r.hash].map(esc).join(','))].join('\n')}`;
}
