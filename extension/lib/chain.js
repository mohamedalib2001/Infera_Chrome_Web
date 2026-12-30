// The activity log's hash chain: each entry carries the SHA-256 of its own fields and of the
// entry before it, so editing, removing or reordering an entry is detected. Shared by the
// extension and scripts/verify-activity.mjs (Node 20+), so both compute exactly the same thing.

export const GENESIS = '0'.repeat(64);
export const FIELDS = ['task', 'kind', 'action', 'site', 'result', 'detail'];

/** The entry's fields as stored and exported: strings, at in milliseconds. */
export function normalize(e) {
  const out = { at: Number(e.at) };
  for (const f of FIELDS) out[f] = e[f] == null ? '' : String(e[f]);
  return out;
}

export async function entryHash(e) {
  const text = JSON.stringify([e.seq, e.at, ...FIELDS.map((f) => e[f]), e.prev]);
  const buf = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Seals new entries onto the chain after `head` ({seq, hash} of the last entry, or null). */
export async function seal(entries, head) {
  let seq = head?.seq ?? 0;
  let prev = head?.hash ?? GENESIS;
  const out = [];
  for (const raw of entries) {
    const e = { seq: ++seq, ...normalize(raw), prev };
    e.hash = await entryHash(e);
    out.push(e);
    prev = e.hash;
  }
  return out;
}

/**
 * Checks a run of entries (oldest first). The first sealed entry is trusted as the start: older
 * ones may have been trimmed (the log keeps the last 5,000) or cleared. Entries from before the
 * chain existed (no hash) are counted as unsealed.
 * → { ok, checked, unsealed, from, to, brokenAt, reason: 'changed' | 'missing' | 'order' }
 */
export async function verify(rows) {
  let unsealed = 0;
  let last = null;
  let checked = 0;
  let from = null;
  for (const r of rows) {
    if (!r.hash) { if (last) return { ok: false, checked, unsealed, from, to: last.seq, brokenAt: last.seq + 1, reason: 'changed' }; unsealed++; continue; }
    const e = { seq: Number(r.seq), ...normalize(r), prev: r.prev };
    if (last) {
      if (e.seq <= last.seq) return { ok: false, checked, unsealed, from, to: last.seq, brokenAt: e.seq, reason: 'order' };
      if (e.seq !== last.seq + 1 || e.prev !== last.hash) return { ok: false, checked, unsealed, from, to: last.seq, brokenAt: last.seq + 1, reason: 'missing' };
    }
    if (await entryHash(e) !== r.hash) return { ok: false, checked, unsealed, from, to: last?.seq ?? null, brokenAt: e.seq, reason: 'changed' };
    from ??= e.seq;
    last = { seq: e.seq, hash: r.hash };
    checked++;
  }
  return { ok: true, checked, unsealed, from, to: last?.seq ?? null };
}
