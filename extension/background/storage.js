// chrome.storage helpers + settings with defaults + managed (enterprise) policy.
import { STORAGE_KEYS, DEFAULT_MODEL, PERMISSION_MODES } from './constants.js';

export const DEFAULT_SETTINGS = {
  inferaUrl: '',   // unpacked developer builds only: a local test server (see auth.js)
  model: DEFAULT_MODEL,
  // auto | fast | balanced | power pick the model per task; manual uses `model` as chosen.
  // Existing installs keep their chosen model; new installs start on auto (service worker).
  operatingMode: 'manual',
  effort: 'medium',   // Opus 5.5 at medium beats Opus 5 at high, for far fewer tokens
  permissionMode: PERMISSION_MODES.AUTO,
  safetyChecker: true,
  language: 'auto',
  theme: 'dark',       // dark | light | auto (follow the system)
  voiceReplies: false,   // read answers and approval requests aloud
  voiceHandsFree: false, // listen again after each spoken reply
  voiceAutoSend: true,   // send a dictated request as soon as you stop speaking
  notifications: true,
  sound: true,
  userBlocklist: [],
  readOnlySites: [],   // sites the agent may read but not change (also set by the organization's policy)
  relayUrl: '',
  relayEnabled: false,
  remoteDomainClassifier: '', // optional URL template, e.g. https://api.infera.ai/domain_info?domain={domain}
  defaultKeepTabs: false,
  webResearch: true,   // web search + web fetch (server tools) with models that support them
  memory: true,        // long-term memory of the user's preferences
  allTabsAccess: true, // the agent may see and manage every tab (all_tabs), not only its group
  remoteTasks: true,   // run tasks sent from the person's Infera Agent account (app, phone)
  syncHistory: true,   // keep conversations in the person's INFERA Agent account (all devices)
  taskBudget: 3,       // per task, in the account currency: ask before spending more (0 = no limit)
};

export async function getLocal(key, fallback) {
  const r = await chrome.storage.local.get(key);
  return r[key] === undefined ? fallback : r[key];
}

export async function setLocal(key, value) {
  await chrome.storage.local.set({ [key]: value });
}

export async function getSettings() {
  const s = await getLocal(STORAGE_KEYS.SETTINGS, {});
  const managed = await getManagedPolicy();
  const merged = { ...DEFAULT_SETTINGS, ...s };
  // Personal API keys and custom model endpoints are not supported; drop any
  // left over from an older version.
  delete merged.apiKey; delete merged.apiBaseUrl; delete merged.oauth;
  if (!s.permissionMode && managed.defaultPermissionMode) merged.permissionMode = managed.defaultPermissionMode;
  if (managed.relayUrl) merged.relayUrl = managed.relayUrl;
  if (managed.disableSkipAllApprovals && merged.permissionMode === PERMISSION_MODES.SKIP_ALL) {
    merged.permissionMode = PERMISSION_MODES.AUTO;
  }
  // What the organization's IT admin turned off or requires wins over the person's own choice.
  const locked = [];
  for (const f of disabledFeatures(managed)) {
    const key = FEATURE_SETTING[f];
    if (key) { merged[key] = false; locked.push(key); }
  }
  if (managed.requireReviewer === true) { merged.reviewer = true; locked.push('reviewer'); }
  merged.locked = locked;
  return merged;
}

// Features an admin can turn off with the disabledFeatures policy, and the setting each one forces off.
export const FEATURE_SETTING = {
  voice: 'voice',
  remoteTasks: 'remoteTasks',
  helpers: 'helpers',
  devtools: 'devTools',
  memory: 'memory',
  webResearch: 'webResearch',
  allTabs: 'allTabsAccess',
  workflowImport: 'workflowImport',
  watchers: 'watchers',
};

/** The known features the policy turns off (unknown names are ignored). */
export function disabledFeatures(managed) {
  return Array.isArray(managed?.disabledFeatures) ? managed.disabledFeatures.filter((f) => f in FEATURE_SETTING) : [];
}

export async function updateSettings(patch) {
  delete patch.locked; // computed from the policy, never stored
  // A setting the organization decides is not saved as the person's own choice.
  const managed = await getManagedPolicy();
  for (const f of disabledFeatures(managed)) delete patch[FEATURE_SETTING[f]];
  if (managed.requireReviewer === true) delete patch.reviewer;
  const cur = await getLocal(STORAGE_KEYS.SETTINGS, {});
  const next = { ...cur, ...patch };
  await setLocal(STORAGE_KEYS.SETTINGS, next);
  return getSettings();
}

let managedCache = null;
export async function getManagedPolicy() {
  if (managedCache) return managedCache;
  try {
    managedCache = (await chrome.storage.managed.get(null)) || {};
  } catch {
    managedCache = {};
  }
  return managedCache;
}
chrome.storage.onChanged.addListener((_changes, area) => {
  if (area === 'managed') managedCache = null;
});

export function uuid() {
  return crypto.randomUUID();
}
