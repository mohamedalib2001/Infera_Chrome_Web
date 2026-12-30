// End-to-end test of the policy an organization's IT admin sets through Chrome (Google Admin,
// Group Policy or a policy file). It writes a real Chrome policy file for the extension, so
// Chrome itself delivers it through chrome.storage.managed, as on a managed computer.
// Needs write access to Chrome's policy folder (root, or `sudo mkdir -p <dir> && sudo chmod a+rwx <dir>`).
//   CHROME_PATH=... node scripts/e2e-policy.mjs
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const extPath = path.join(root, '..', 'extension');
const outDir = process.env.OUT_DIR || fs.mkdtempSync(path.join(os.tmpdir(), 'infera-policy-out-'));
// Chrome for Testing (Playwright's Chromium), Google Chrome and Chromium read these folders on Linux.
const POLICY_DIRS = ['/etc/opt/chrome_for_testing/policies/managed', '/etc/opt/chrome/policies/managed', '/etc/chromium/policies/managed'];
const FILE = 'infera-agent-e2e.json';

const checks = [];
const check = (name, ok, info = '') => checks.push({ name, ok: !!ok, info });
const launch = () => chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), 'infera-policy-')), {
  headless: true,
  executablePath: process.env.CHROME_PATH || chromium.executablePath(),
  args: [`--disable-extensions-except=${extPath}`, `--load-extension=${extPath}`],
});
const worker = async (ctx) => {
  let [sw] = ctx.serviceWorkers();
  if (!sw) sw = await ctx.waitForEvent('serviceworker');
  for (let i = 0; i < 100 && !(await sw.evaluate(() => !!self.__infera)); i++) await new Promise((r) => setTimeout(r, 100));
  return sw;
};

// The company's audit endpoint: down for the first request, then up.
const received = [];
let auditCalls = 0;
const server = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/audit') {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', () => {
      auditCalls++;
      if (auditCalls === 1) { res.writeHead(503); res.end(); return; }
      received.push(JSON.parse(body));
      res.writeHead(204); res.end();
    });
    return;
  }
  res.writeHead(404); res.end();
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const auditUrl = `http://127.0.0.1:${server.address().port}/audit`;

// The extension's id (fixed by the manifest key, read from a first run to be sure).
let ctx = await launch();
const extId = (await worker(ctx)).url().split('/')[2];
await ctx.close();

const policy = { disabledFeatures: ['voice', 'memory', 'helpers', 'workflowImport', 'watchers', 'notAFeature'], requireReviewer: true, blocklist: ['blocked.example'], readOnlySites: ['crm.example.com'], auditUrl };
const written = [];
for (const dir of POLICY_DIRS) {
  try {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, FILE), JSON.stringify({ '3rdparty': { extensions: { [extId]: policy } } }));
    written.push(dir);
  } catch { /* not writable: the folder of another browser */ }
}
if (!written.length) {
  console.error(`Cannot write a Chrome policy file (tried ${POLICY_DIRS.join(', ')}). Run as root or make the folder writable.`);
  process.exit(2);
}

try {
  ctx = await launch();
  const sw = await worker(ctx);
  const managed = await sw.evaluate(() => chrome.storage.managed.get(null));
  check('policy: Chrome delivers the policy file to the extension', managed.auditUrl === auditUrl && managed.requireReviewer === true, JSON.stringify(managed));

  const s = await sw.evaluate(() => self.__infera.optionsCall({ type: 'get_settings' }));
  check('policy: turned-off features are off, the reviewer is on, and those settings are locked',
    s.voice === false && s.memory === false && s.helpers === false && s.workflowImport === false && s.reviewer === true
      && ['voice', 'memory', 'helpers', 'workflowImport', 'reviewer'].every((k) => s.locked.includes(k)) && !s.locked.includes('notAFeature'), JSON.stringify({ locked: s.locked }));

  const stored = await sw.evaluate(async () => {
    await self.__infera.updateSettings({ memory: true, reviewer: false, sound: false, locked: ['x'] });
    return (await chrome.storage.local.get('settings')).settings;
  });
  const after = await sw.evaluate(() => self.__infera.getSettings());
  check('policy: saving settings cannot switch a locked one back, other settings still save',
    !('memory' in stored) && !('reviewer' in stored) && !('locked' in stored) && stored.sound === false && after.memory === false && after.reviewer === true, JSON.stringify(stored));

  const wOff = await sw.evaluate(async () => {
    const list = [{ id: 'w1', name: 'x', url: 'https://example.com/', selector: '', condition: { type: 'changed', value: '' }, action: { type: 'notify' }, every: 60, enabled: true, last: null, fired: [] }];
    await chrome.storage.local.set({ watchers: list });
    const r = await self.__infera.checkWatcher('w1');
    return { r, locked: (await self.__infera.getSettings()).locked.includes('watchers') };
  });
  check('policy: watchers turned off by the organization do not check pages', wOff.r.status === 'error' && /turned off/.test(wOff.r.error) && wOff.locked, JSON.stringify(wOff));

  const blocked = await sw.evaluate(() => self.__infera.classifyUrl('https://www.blocked.example/page'));
  check('policy: a site the organization blocked is blocked', blocked.category === 'category_org_blocked', JSON.stringify(blocked));

  const ro = await sw.evaluate(async () => ({
    type: await self.__infera.readOnlyBlock('eu.crm.example.com', 'type'),
    save: await self.__infera.readOnlyBlock('crm.example.com', 'click', { target: { name: 'Save changes', role: 'button' } }),
    link: await self.__infera.readOnlyBlock('crm.example.com', 'click', { target: { name: 'Customers', role: 'link' } }),
    other: await self.__infera.readOnlyBlock('mail.example.com', 'type'),
  }));
  check('policy: read-only sites set by the organization: no typing or saving (subdomains too), reading links allowed, other sites unaffected',
    /read-only \(set by your organization\)/.test(ro.type || '') && /Save changes/.test(ro.save || '') && ro.link === null && ro.other === null, JSON.stringify(ro).slice(0, 300));

  // Audit: three entries; the endpoint is down at first, so they wait and go with the next attempt.
  const first = await sw.evaluate(async () => {
    for (const a of ['navigate', 'click', 'type']) self.__infera.logActivity({ task: 'Audit test', kind: 'tool', action: a, site: 'example.com', result: 'ok' });
    await self.__infera.optionsCall({ type: 'activity_list' }); // writes the log and tries to send
    return (await chrome.storage.local.get('activityOutbox')).activityOutbox?.length;
  });
  check('audit: entries wait in the browser while the endpoint is down', first === 3 && auditCalls === 1 && received.length === 0, `waiting=${first} calls=${auditCalls}`);
  const second = await sw.evaluate(() => self.__infera.sendAudit());
  const batch = received[0];
  check('audit: sent once the endpoint is back, as one JSON batch with the chain fingerprints, then the queue is empty',
    second.sent === 3 && second.waiting === 0 && received.length === 1 && batch.source === 'infera-agent-web' && batch.extensionId === extId
      && batch.rows.map((r) => r.action).join() === 'navigate,click,type' && batch.rows.every((r) => /^\d{4}-\d\d-\d\dT/.test(r.time))
      && batch.rows.every((r, i) => /^[0-9a-f]{64}$/.test(r.hash) && (i === 0 || r.prev === batch.rows[i - 1].hash)), JSON.stringify(second));

  // The settings page: a readable policy card, locked settings, voice off.
  const op = await ctx.newPage();
  await op.setViewportSize({ width: 900, height: 1200 });
  const pageErrors = [];
  op.on('pageerror', (e) => pageErrors.push(e.message));
  await op.goto(`chrome-extension://${extId}/options/options.html`);
  await op.waitForSelector('#policy');
  const card = await op.locator('#policy').innerText();
  check('settings page: the organization policy card lists the rules and the audit endpoint as up to date',
    /blocked\.example/.test(card) && /voice, memory, helpers, workflowImport, watchers · unknown, ignored: notAFeature/.test(card) && card.includes(auditUrl) && /up to date/.test(card), card.slice(0, 400));
  const memLocked = await op.locator('#behaviour label.check', { hasText: 'Set by your organization' }).count();
  check('settings page: memory and reviewer are locked with "Set by your organization"', memLocked === 2 && (await op.locator('#behaviour input:disabled').count()) === 2, String(memLocked));
  check('settings page: the read-only section lists the organization\'s sites as set by the organization', /Set by your organization\s*crm\.example\.com/.test(await op.locator('#readonly').innerText()), await op.locator('#readonly').innerText());
  check('settings page: the voice section says the organization turned it off', /turned this off/.test(await op.locator('#voice').innerText()));
  await op.locator('#policy').scrollIntoViewIfNeeded();
  await op.screenshot({ path: path.join(outDir, 'options-policy.png'), fullPage: true });

  // The side panel: no microphone button.
  const sp = await ctx.newPage();
  sp.on('pageerror', (e) => pageErrors.push(e.message));
  await sp.goto(`chrome-extension://${extId}/sidepanel/sidepanel.html`);
  await sp.waitForTimeout(1200);
  check('side panel: the microphone button is hidden', await sp.locator('#btnMic').isHidden(), await sp.evaluate(() => JSON.stringify({ h: document.querySelector('#btnMic').hidden, sel: document.querySelector('#modelSel').options.length, title: document.title })));
  check('no page errors', pageErrors.length === 0, pageErrors.join('; '));
} finally {
  await ctx?.close().catch(() => {});
  for (const dir of written) fs.rmSync(path.join(dir, FILE), { force: true });
  server.close();
}

let fails = 0;
for (const c of checks) { if (!c.ok) fails++; console.log(`${c.ok ? 'PASS' : 'FAIL'}  ${c.name}${c.info && !c.ok ? `  (${c.info})` : ''}`); }
console.log(fails ? `${fails} policy check(s) failed` : `All ${checks.length} policy checks passed`);
process.exit(fails ? 1 : 0);
