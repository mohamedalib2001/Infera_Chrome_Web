// Read-only sites: the agent may open them, read them and move around in them (scroll, open
// menus and tabs, follow links, search-free navigation keys), but may not change anything there:
// no typing, no form fields, no uploads, no scripts, no code edits, no drag and drop, and no
// clicks on controls that save, send, delete or otherwise change data. Set by the organization
// (readOnlySites policy) or by the person (Settings → Read-only sites). Used by the agent's
// actions (tools/executor.js) and by fast replay (replay.js).
import { getManagedPolicy, getSettings } from './storage.js';
import { hostMatches } from './domain-safety.js';

// Controls whose name says they change data (English and Arabic).
const CHANGE = /\b(save|submit|send|delete|remove|update|confirm|apply|approve|reject|publish|post|create|add|edit|modify|rename|archive|upload|import|assign|transfer|cancel|pay|order|book|reserve|accept|decline|merge|deploy|reply|comment|register|subscribe|unsubscribe|enable|disable|reset|restore|share|invite)\b|حفظ|احفظ|إرسال|ارسال|أرسل|ارسل|حذف|احذف|إزالة|ازالة|تحديث|تأكيد|تاكيد|أكد|اكد|اعتماد|اعتمد|رفض|ارفض|نشر|انشر|إضافة|اضافة|أضف|اضف|تعديل|عدل|إلغاء|الغاء|موافقة|وافق|دفع|ادفع|حجز|احجز|استيراد|رفع|ارفع|مشاركة|شارك|تفعيل|تعطيل/i;
// Controls that change state by themselves.
const CHANGE_ROLES = /^(checkbox|switch|radio|menuitemcheckbox|menuitemradio|option|slider|spinbutton)$/i;
// Keys that move around a page without changing it.
const NAV_KEY = /^(arrow(up|down|left|right)|up|down|left|right|page_?up|page_?down|pageup|pagedown|home|end|tab|shift\+tab|escape|esc)$/i;

/** {by: 'organization' | 'you', pattern} when the host is read-only, else null. */
export async function readOnlyRule(host) {
  host = String(host || '').toLowerCase();
  if (!host) return null;
  const policy = await getManagedPolicy();
  const org = (Array.isArray(policy.readOnlySites) ? policy.readOnlySites : []).find((p) => hostMatches(host, String(p)));
  if (org) return { by: 'organization', pattern: org };
  const own = ((await getSettings()).readOnlySites || []).find((p) => hostMatches(host, String(p)));
  return own ? { by: 'you', pattern: own } : null;
}

/** Does this click change something? target: {name, role, type, tag} as the page describes it. */
export function changesData(target) {
  if (!target) return false;
  const role = String(target.role || '');
  const type = String(target.type || '').toLowerCase();
  if (['submit', 'reset', 'file', 'checkbox', 'radio'].includes(type)) return true;
  if (CHANGE_ROLES.test(role)) return true;
  return CHANGE.test(String(target.name || ''));
}

/**
 * Why an operation is refused on a read-only site, or null when it is allowed.
 * op: click | type | key | form | upload | script | editor | drag
 */
export async function readOnlyBlock(host, op, { target, keys } = {}) {
  const rule = await readOnlyRule(host);
  if (!rule) return null;
  if (op === 'click' && !changesData(target)) return null;
  if (op === 'key' && String(keys || '').trim().split(/\s+/).every((k) => NAV_KEY.test(k))) return null;
  const who = rule.by === 'organization' ? 'your organization' : 'you';
  return `${host} is read-only (set by ${who}): the agent may read it and move around in it, but not type, fill in forms, upload, run scripts or press controls that change data${target?.name ? ` such as "${String(target.name).slice(0, 60)}"` : ''}. Do not look for another way to make the change. Tell the user what you found and that they must make the change themselves.`;
}
