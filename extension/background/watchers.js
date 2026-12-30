// Watchers: the agent starts when something happens, not only when asked. A watcher checks a page
// (or one part of it, by CSS selector) every few minutes in a minimized background window, with
// the person's own sign-ins and without any model cost. When its condition becomes true it
// notifies, runs an agent task (told what changed), or runs a recorded workflow.
// Conditions fire on the change from false to true, so a met condition does not fire every check.
import { getLocal, setLocal, getSettings, uuid } from './storage.js';
import { waitForLoad } from './page.js';
import { classifyUrl, isBlockedCategory } from './domain-safety.js';
import { parseNumber, conditionMet } from '../lib/watch-match.js';

export { parseNumber, conditionMet };

const KEY = 'watchers';
const PREFIX = 'infera-watch:';
export const MAX_WATCHERS = 20;
export const INTERVALS = [5, 15, 30, 60, 180, 360, 720, 1440]; // minutes
export const CONDITIONS = ['changed', 'contains', 'absent', 'below', 'above'];
export const ACTIONS = ['notify', 'task', 'workflow'];

export async function listWatchers() {
  return getLocal(KEY, []);
}

const id2alarm = (id) => PREFIX + id;
export const watcherIdFromAlarm = (name) => (name.startsWith(PREFIX) ? name.slice(PREFIX.length) : null);

async function arm(w) {
  await chrome.alarms.clear(id2alarm(w.id));
  if (w.enabled) await chrome.alarms.create(id2alarm(w.id), { delayInMinutes: w.every, periodInMinutes: w.every });
}

export async function rearmWatchers() {
  for (const w of await listWatchers()) await arm(w);
}

/** Validates and stores a watcher; returns it. */
export async function saveWatcher(input) {
  const all = await listWatchers();
  const old = input.id ? all.find((w) => w.id === input.id) : null;
  let url;
  try { url = new URL(String(input.url || '')); } catch { throw new Error('A watcher needs the full address of the page, e.g. https://example.com/product.'); }
  if (!/^https?:$/.test(url.protocol)) throw new Error('A watcher can only check web pages (http or https).');
  const c = await classifyUrl(url.href);
  if (isBlockedCategory(c.category)) throw new Error(`${url.hostname} is blocked (${c.reason || c.category}), so it cannot be watched.`);
  const condition = { type: String(input.condition?.type || 'changed'), value: input.condition?.value ?? '' };
  if (!CONDITIONS.includes(condition.type)) throw new Error(`The condition must be one of: ${CONDITIONS.join(', ')}.`);
  if (['contains', 'absent'].includes(condition.type) && !String(condition.value).trim()) throw new Error('Say which text to look for.');
  if (['below', 'above'].includes(condition.type)) {
    const n = parseNumber(String(condition.value));
    if (n == null) throw new Error('Give the number to compare with, e.g. 100.');
    condition.value = n;
  }
  const action = { type: String(input.action?.type || 'notify'), prompt: String(input.action?.prompt || ''), shortcutId: String(input.action?.shortcutId || '') };
  if (!ACTIONS.includes(action.type)) throw new Error(`The action must be one of: ${ACTIONS.join(', ')}.`);
  if (action.type === 'task' && !action.prompt.trim()) throw new Error('Say what the agent should do when the condition is met.');
  if (action.type === 'workflow' && !action.shortcutId) throw new Error('Choose the workflow to run.');
  const every = INTERVALS.reduce((best, m) => (Math.abs(m - Number(input.every || 60)) < Math.abs(best - Number(input.every || 60)) ? m : best), 60);
  if (!old && all.length >= MAX_WATCHERS) throw new Error(`You can keep up to ${MAX_WATCHERS} watchers. Delete one first.`);
  const changedSpec = old && (old.url !== url.href || old.selector !== String(input.selector || '') || old.condition.type !== condition.type);
  const w = {
    id: old?.id || uuid(),
    name: String(input.name || '').trim() || `${url.hostname}${url.pathname === '/' ? '' : url.pathname}`.slice(0, 60),
    url: url.href,
    selector: String(input.selector || '').trim(),
    condition,
    action,
    every,
    once: !!input.once, // pause after the first time it fires
    enabled: input.enabled !== false,
    createdAt: old?.createdAt || Date.now(),
    last: changedSpec ? null : old?.last || null, // a new target starts a new baseline
    fired: old?.fired || [],
  };
  await setLocal(KEY, [...all.filter((x) => x.id !== w.id), w]);
  await arm(w);
  return w;
}

export async function deleteWatcher(id) {
  await chrome.alarms.clear(id2alarm(id));
  await setLocal(KEY, (await listWatchers()).filter((w) => w.id !== id));
}

export async function setWatcherEnabled(id, enabled) {
  const all = await listWatchers();
  const w = all.find((x) => x.id === id);
  if (!w) throw new Error('Watcher not found.');
  w.enabled = !!enabled;
  await setLocal(KEY, all);
  await arm(w);
  return w;
}

async function fingerprintOf(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].slice(0, 16).map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Reads the page (or the selector's part) in a minimized window that is closed afterwards. */
async function readPage(url, selector) {
  const win = await chrome.windows.create({ url, state: 'minimized', focused: false });
  const tabId = win.tabs[0].id;
  try {
    await waitForLoad(tabId, 30_000).catch(() => {});
    // Pages that render with JavaScript: wait until the part appears (up to 8 s).
    let out = null;
    for (let i = 0; i < 16; i++) {
      [{ result: out }] = await chrome.scripting.executeScript({
        target: { tabId },
        func: (sel) => {
          const el = sel ? document.querySelector(sel) : document.body;
          const text = el ? (el.innerText || el.textContent || '') : '';
          return { found: !!el, text: text.replace(/\s+/g, ' ').trim().slice(0, 20_000), title: document.title, url: location.href };
        },
        args: [selector || ''],
      });
      if (out.found && out.text) break;
      await new Promise((r) => setTimeout(r, 500));
    }
    return out;
  } finally {
    await chrome.windows.remove(win.id).catch(() => {});
  }
}

/**
 * Checks one watcher now. run(watcher, change) performs its action when the condition starts to hold.
 * → { status: 'met' | 'not_met' | 'baseline' | 'error', fired, text?, error? }
 */
export async function checkWatcher(id, { run } = {}) {
  let all = await listWatchers();
  let w = all.find((x) => x.id === id);
  if (!w) return { status: 'error', error: 'Watcher not found.' };
  const settings = await getSettings();
  if (settings.watchers === false) return { status: 'error', error: 'Watchers are turned off.' };
  let result;
  try {
    const c = await classifyUrl(w.url);
    if (isBlockedCategory(c.category)) throw new Error(`${c.host || w.url} is blocked (${c.reason || c.category}).`);
    const page = await readPage(w.url, w.selector);
    if (w.selector && !page.found) throw new Error(`The part "${w.selector}" was not found on the page.`);
    const fp = await fingerprintOf(page.text);
    const prev = w.last;
    const prevFp = prev?.fingerprint ?? null;
    const met = conditionMet(w.condition, page.text, prevFp, fp);
    // "changed": the first check only sets the baseline. Other conditions fire when they start to
    // hold (also on the first check: "tell me when it is in stock" while it already is).
    const baseline = w.condition.type === 'changed' && prevFp == null;
    const fire = w.condition.type === 'changed' ? met : met && !prev?.met;
    result = { status: baseline ? 'baseline' : met ? 'met' : 'not_met', fired: fire, text: page.text.slice(0, 300) };
    const change = { before: prev?.excerpt || '', after: page.text.slice(0, 1500), title: page.title, url: page.url, value: parseNumber(page.text) };
    w.last = { at: Date.now(), status: result.status, met, fingerprint: fp, excerpt: page.text.slice(0, 1500), title: page.title };
    if (fire) {
      w.fired = [{ at: Date.now(), excerpt: page.text.slice(0, 300) }, ...(w.fired || [])].slice(0, 10);
      if (w.once) w.enabled = false;
    }
    all = await listWatchers();
    await setLocal(KEY, all.map((x) => (x.id === w.id ? w : x)));
    if (fire && w.once) await arm(w);
    if (fire) await run?.(w, change);
  } catch (e) {
    result = { status: 'error', fired: false, error: e.message };
    all = await listWatchers();
    w = all.find((x) => x.id === id) || w;
    w.last = { ...(w.last || {}), at: Date.now(), status: 'error', error: e.message };
    await setLocal(KEY, all.map((x) => (x.id === w.id ? w : x)));
  }
  return result;
}

/** Reads the watched part once, without storing anything or firing: to confirm a new watcher. */
export async function probeWatcher(w) {
  const page = await readPage(w.url, w.selector);
  return { found: page.found, text: page.text.slice(0, 300), number: parseNumber(page.text), met: conditionMet(w.condition, page.text, null, null) };
}

/** A short description, e.g. "price below 100", in the agent's and the panel's words. */
export function describeCondition(c, ar = false) {
  const v = c.value;
  switch (c.type) {
    case 'changed': return ar ? 'عند أي تغيير' : 'when it changes';
    case 'contains': return ar ? `عند ظهور «${v}»` : `when "${v}" appears`;
    case 'absent': return ar ? `عند اختفاء «${v}»` : `when "${v}" disappears`;
    case 'below': return ar ? `عندما يقل الرقم عن ${v}` : `when the number drops below ${v}`;
    case 'above': return ar ? `عندما يزيد الرقم عن ${v}` : `when the number rises above ${v}`;
    default: return c.type;
  }
}
