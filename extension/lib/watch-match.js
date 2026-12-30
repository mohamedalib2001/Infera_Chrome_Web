// Watcher conditions: pure functions shared by the extension and the Node tests.

/** First number in a text: Arabic-Indic digits, thousands separators and decimal commas handled. */
export function parseNumber(text) {
  const s = String(text || '')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0))
    .replace(/٫/g, '.').replace(/[٬\u00a0\u202f]/g, ',');
  const m = s.match(/-?\d{1,3}(?:[,.' ]\d{3})+(?:[.,]\d+)?|-?\d+(?:[.,]\d+)?/);
  if (!m) return null;
  let n = m[0].replace(/[' ]/g, '');
  // "1,234.56" / "1.234,56" / "12,5": the last separator followed by 1–2 digits is the decimal one.
  const dec = n.match(/[.,](\d{1,2})$/);
  if (dec) n = `${n.slice(0, -dec[0].length).replace(/[.,]/g, '')}.${dec[1]}`;
  else n = n.replace(/[.,]/g, '');
  const v = Number(n);
  return Number.isFinite(v) ? v : null;
}

/** Whether the condition holds for this text (edge detection is done by the caller). */
export function conditionMet(cond, text, prevFingerprint, fingerprint) {
  const t = String(text || '').toLowerCase();
  switch (cond.type) {
    case 'changed': return prevFingerprint != null && prevFingerprint !== fingerprint;
    case 'contains': return t.includes(String(cond.value).toLowerCase());
    case 'absent': return !t.includes(String(cond.value).toLowerCase());
    case 'below': { const n = parseNumber(text); return n != null && n < Number(cond.value); }
    case 'above': { const n = parseNumber(text); return n != null && n > Number(cond.value); }
    default: return false;
  }
}
