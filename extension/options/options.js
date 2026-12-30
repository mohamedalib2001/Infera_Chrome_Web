// Infera Agent — settings page.
import { FEATURE_SETTING } from '../background/storage.js';
import { setLanguage, currentLang, MODE_LABEL, t } from '../lib/i18n.js';
import { COMPANY, companyLine, icoLine } from '../lib/company.js';
import { icon } from '../lib/icons.js';

const $ = (s) => document.querySelector(s);
const send = (type, extra = {}) => chrome.runtime.sendMessage({ type, ...extra }).then((r) => { if (r?.error) throw new Error(r.error); return r?.data; });
const el = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v !== undefined && v !== null && v !== false) e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null) e.append(k.nodeType ? k : document.createTextNode(String(k)));
  return e;
};

const L = {
  en: {
    about: 'About and legal', aboutHint: 'Infera Agent Web is published and operated by:', privacyPolicy: 'Privacy policy', terms: 'Terms of use', supportMail: 'Support', privacyMail: 'Privacy and data requests', ico: 'You can also complain to the UK Information Commissioner\'s Office (ico.org.uk).',
    activity: 'Activity log', activityHint: 'What the agent did, where and when: {n} entries kept in this browser only (the last 5,000). Export them as a CSV file for your records or your company\'s audit.', activityExport: 'Export CSV', activityClear: 'Clear', activityClearQ: 'Clear the whole activity log?', activityVerify: 'Verify', chainOk: 'Intact: {n} entries (#{from}–#{to}) unchanged, none missing.', chainUnsealed: '{n} older entries were recorded before verification existed.', chainChanged: 'Entry #{seq} was changed after it was recorded.', chainMissing: 'Entries are missing at #{seq}: removed after they were recorded.', chainOrder: 'Entries were reordered at #{seq}.',
    voiceTitle: 'Voice control', voiceHint: 'Click the microphone in the side panel (or press Ctrl+Shift+Space) and speak your request in Arabic or English. While a task runs, say "stop", "pause", "resume", "take over" or "give control back"; answer an approval with "yes" or "no".', voiceAuto: 'Send a spoken request as soon as I stop speaking', voiceReplies: 'Read answers and approval requests aloud', voiceHands: 'Hands-free: listen again after each spoken reply', voicePrivacy: 'Speech is recognised on this device when Chrome has the language installed; otherwise Chrome sends the audio to Google\'s speech service to turn it into text. Only the resulting text reaches Infera Agent, like a typed request. Spoken replies are made by the browser on this device.',
    reviewerOn: 'Independent reviewer: after a task of several steps, a second model checks the result on the page before the task counts as done (one small extra charge per task)',
    remoteTasks: 'Run tasks I send from my Infera Agent account (app or phone) in this browser', teamRules: 'Your team ({orgs}) applies its rules here: {n} blocked sites.', teamCap: 'Daily limit: {cap}.', teamOff: 'The team has turned the browser agent off.', fromApp: 'from the app',
    modelsTitle: 'Models & performance', modelsHint: 'Choose how much power the agent uses. An operating mode picks the model and thinking effort for each new task; or choose one model for every task.', chooseModel: 'Or choose a model',
    subtitle: 'Settings, permissions and connections', account: 'Infera Agent account', accountHint: 'Sign in with your INFERA Agent account on inferaagent.com. Model requests go through INFERA Agent and are paid from your credits, so no API key is stored in the browser. An INFERA Agent account is required to use the extension.',
    signIn: 'Sign in', signOut: 'Sign out', signedIn: 'Signed in', notSignedIn: 'Not signed in',
    behaviour: 'Agent behaviour', behaviourHint: 'Defaults for new tasks. You can also change the model and approval mode from the side panel.',
    model: 'Default model', effort: 'Effort', mode: 'Approval mode', safety: 'Independent safety checker for each action (Automatically approve mode)', language: 'Interface language',
    notif: 'Desktop notification when a background task finishes', sound: 'Play a sound when a task finishes',
    web: 'Web research: the agent can search the web and read pages without opening tabs (each search is charged to your credits)',
    memoryOn: 'Long-term memory: remember the preferences you share, for future conversations',
    allTabs: 'Whole browser: the agent can see, close and take over any open tab (not only its own group)',
    sync: 'Save my conversations in my Infera Agent account (history on all my devices; screenshots are not saved; kept 90 days)',
    memory: 'Memory', memoryHint: 'Things you asked the agent to remember, kept in your Infera Agent account so they follow you to every device. The newest and pinned ones are shown to the agent at the start of each conversation; it searches the rest when a task needs them.', memoryCount: '{n} of {max} memories', memorySearch: 'Search memories…', pinned: 'Pinned',
    noMemory: 'Nothing saved yet. Tell the agent "remember that…" to add something.', clearMemory: 'Forget everything', clearMemoryQ: 'Delete all memories?',
    sites: 'Your approved sites', sitesHint: 'Sites where you chose "Always allow". Entries are integrity-protected; tampered entries are ignored.',
    site: 'Site', since: 'Approved', status: 'Status', revoke: 'Revoke', revokeAll: 'Revoke all', none: 'No approved sites yet.', valid: 'valid', tampered: 'tampered (ignored)',
    blocklist: 'Personal blocklist', blocklistHint: 'One domain per line. Infera will never open or act on these sites (subdomains included). Banking, trading, crypto, adult and piracy sites are blocked by default.',
    connections: 'Connections', native: 'Infera Code / Desktop (native messaging)', reconnect: 'Reconnect', relay: 'Cloud bridge relay (for cloud-hosted sessions)', relayUrl: 'Relay URL (wss://…)', relayOn: 'Enable cloud bridge',
    classifier: 'Remote domain classifier URL (optional, use {domain})', nativeHelp: 'Install the native host so Infera Code or any MCP client can drive this browser:',
    policy: 'Organization policy', policyHint: 'Set by your IT administrator through Chrome. These rules apply in this browser and cannot be changed here.',
    orgSet: 'Set by your organization', orgOffSection: 'Your organization has turned this off.', polEnabled: 'Browser agent', polOff: 'Turned off', polAllow: 'Only these sites', polBlock: 'Blocked sites', polFeatures: 'Features turned off', polReviewer: 'Independent reviewer required', polAudit: 'Activity sent to', polAuditOk: 'up to date', polAuditWait: '{n} entries waiting (endpoint unreachable)', polAuditBad: 'not used: must be https', polRaw: 'Full policy', polIgnored: 'unknown, ignored', readOnly: 'Read-only sites', readOnlyHint: 'The agent may open these sites, read them and move around in them, but never changes anything there: no typing, no forms, no uploads, and no buttons that save, send or delete. One site per line; subdomains are included.',
    mic: 'Microphone access for workflow narration', micBtn: 'Allow microphone', micOk: 'Microphone allowed. You can close this tab.',
    save: 'Save', saved: 'Saved ✓',
    remote: 'Remote MCP servers', remoteHint: 'Tools from these MCP servers (Streamable HTTP) are offered to the agent. Every call asks for the REMOTE_MCP permission unless you allow the server.',
    srvName: 'Name', srvUrl: 'URL (https://…/mcp)', srvAuth: 'Authorization header (optional)', add: 'Add server', remove: 'Remove', noServers: 'No remote MCP servers.',
  },
  ar: {
    about: 'عن الإضافة والمعلومات القانونية', aboutHint: 'تنشر إضافة Infera Agent Web وتشغّلها:', privacyPolicy: 'سياسة الخصوصية', terms: 'شروط الاستخدام', supportMail: 'الدعم', privacyMail: 'الخصوصية وطلبات البيانات', ico: 'ويحق لك أيضًا تقديم شكوى إلى مكتب مفوّض المعلومات في المملكة المتحدة (ico.org.uk).',
    remoteTasks: 'نفّذ في هذا المتصفح المهام التي أرسلها من حسابي على إنفرا إيجنت (التطبيق أو الهاتف)', teamRules: 'يطبّق فريقك ({orgs}) قواعده هنا: {n} موقعًا محظورًا.', teamCap: 'الحد اليومي: {cap}.', teamOff: 'أوقف الفريق وكيل المتصفح.', fromApp: 'من التطبيق',
    modelsTitle: 'النماذج والأداء', modelsHint: 'اختر مقدار القوة التي يستخدمها الوكيل. وضع التشغيل يختار النموذج ومستوى التفكير لكل مهمة جديدة، أو اختر نموذجًا واحدًا لكل المهام.', chooseModel: 'أو اختر نموذجًا',
    activity: 'سجل النشاط', activityHint: 'ما فعله الوكيل وأين ومتى: {n} إدخالًا محفوظة في هذا المتصفح فقط (آخر 5000). صدّرها كملف CSV لسجلاتك أو لتدقيق شركتك.', activityExport: 'تصدير CSV', activityClear: 'مسح', activityClearQ: 'مسح سجل النشاط كله؟', activityVerify: 'تحقّق', chainOk: 'سليم: {n} إدخالًا (#{from}–#{to}) لم يتغيّر منها شيء ولم يُحذف شيء.', chainUnsealed: '{n} إدخالًا أقدم سُجّلت قبل وجود التحقق.', chainChanged: 'الإدخال #{seq} عُدّل بعد تسجيله.', chainMissing: 'إدخالات ناقصة عند #{seq}: حُذفت بعد تسجيلها.', chainOrder: 'أُعيد ترتيب الإدخالات عند #{seq}.', voiceTitle: 'التحكم الصوتي', voiceHint: 'اضغط الميكروفون في اللوحة الجانبية (أو Ctrl+Shift+Space) وقل طلبك بالعربية أو الإنجليزية. أثناء التنفيذ قل «توقف» أو «إيقاف مؤقت» أو «كمل» أو «خليني» أو «ارجع للوكيل»، وأجب طلب الموافقة بـ«نعم» أو «لا».', voiceAuto: 'أرسل الطلب المنطوق فور انتهائي من الكلام', voiceReplies: 'اقرأ الإجابات وطلبات الموافقة بصوت مسموع', voiceHands: 'بدون يدين: استمع من جديد بعد كل رد منطوق', voicePrivacy: 'يُتعرَّف على الكلام على هذا الجهاز إن كانت اللغة مثبّتة في كروم؛ وإلا يرسل كروم الصوت إلى خدمة الكلام من Google لتحويله إلى نص. لا يصل إلى إنفرا إيجنت إلا النص الناتج، مثل الطلب المكتوب. والرد المنطوق يصدره المتصفح على هذا الجهاز.', reviewerOn: 'مراجِع مستقل: بعد كل مهمة من عدة خطوات يتحقق نموذج ثانٍ من النتيجة على الصفحة قبل اعتبارها منجزة (تكلفة إضافية صغيرة لكل مهمة)', subtitle: 'الإعدادات والأذونات والاتصالات', account: 'حساب إنفرا إيجنت', accountHint: 'سجّل الدخول بحسابك على inferaagent.com. تمرّ طلبات النموذج عبر إنفرا إيجنت وتُخصم من رصيدك، فلا يُخزَّن أي مفتاح API في المتصفح. استخدام الإضافة يتطلب حسابًا على إنفرا إيجنت.',
    signIn: 'تسجيل الدخول', signOut: 'تسجيل الخروج', signedIn: 'تم تسجيل الدخول', notSignedIn: 'لم يتم تسجيل الدخول',
    behaviour: 'سلوك الوكيل', behaviourHint: 'الإعدادات الافتراضية للمهام الجديدة، ويمكن تغيير النموذج ووضع الموافقة من اللوحة الجانبية أيضًا.',
    model: 'النموذج الافتراضي', effort: 'مستوى الجهد', mode: 'وضع الموافقة', safety: 'فاحص أمان مستقل لكل إجراء (في وضع الموافقة التلقائية)', language: 'لغة الواجهة',
    notif: 'إشعار سطح المكتب عند انتهاء مهمة في الخلفية', sound: 'تشغيل صوت عند انتهاء المهمة',
    web: 'البحث في الإنترنت: يبحث الوكيل ويقرأ الصفحات دون فتح تبويبات (كل عملية بحث تُخصم من رصيدك)',
    memoryOn: 'الذاكرة الدائمة: تذكّر التفضيلات التي تشاركها في المحادثات القادمة',
    allTabs: 'المتصفح كاملًا: يستطيع الوكيل رؤية أي تبويب مفتوح وإغلاقه والعمل عليه (وليس مجموعته فقط)',
    sync: 'حفظ محادثاتي في حسابي على إنفرا إيجنت (السجل على كل أجهزتي؛ لا تُحفظ لقطات الشاشة؛ تُحفظ 90 يومًا)',
    memory: 'الذاكرة', memoryHint: 'ما طلبت من الوكيل أن يتذكره، محفوظ في حسابك على Infera Agent فيرافقك على كل أجهزتك. يرى الوكيل الأحدث والمثبّت منها في بداية كل محادثة، ويبحث في الباقي عندما تحتاجه المهمة.', memoryCount: '{n} من {max} ذكرى', memorySearch: 'ابحث في الذاكرة…', pinned: 'مثبّتة',
    noMemory: 'لا يوجد شيء محفوظ بعد. قل للوكيل «تذكّر أن…» لإضافة شيء.', clearMemory: 'نسيان كل شيء', clearMemoryQ: 'حذف كل الذكريات؟',
    sites: 'المواقع التي وافقت عليها', sitesHint: 'المواقع التي اخترت فيها «السماح دائمًا». الإدخالات محمية بتوقيع سلامة، وأي إدخال معدَّل يُتجاهل.',
    site: 'الموقع', since: 'تاريخ الموافقة', status: 'الحالة', revoke: 'إلغاء', revokeAll: 'إلغاء الكل', none: 'لا توجد مواقع موافق عليها بعد.', valid: 'سليم', tampered: 'معدَّل (متجاهَل)',
    blocklist: 'قائمة الحظر الشخصية', blocklistHint: 'نطاق في كل سطر. لن يفتح إنفرا هذه المواقع أو يعمل عليها (بما فيها النطاقات الفرعية). مواقع البنوك والتداول والعملات المشفرة والمحتوى الإباحي والمقرصن محظورة افتراضيًا.',
    connections: 'الاتصالات', native: 'إنفرا كود / سطح المكتب (Native Messaging)', reconnect: 'إعادة الاتصال', relay: 'جسر سحابي (للجلسات المستضافة في السحابة)', relayUrl: 'رابط الجسر (wss://…)', relayOn: 'تفعيل الجسر السحابي',
    classifier: 'رابط مصنّف النطاقات البعيد (اختياري، استخدم {domain})', nativeHelp: 'ثبّت المضيف الأصلي ليتمكن إنفرا كود أو أي عميل MCP من التحكم في هذا المتصفح:',
    policy: 'سياسة المؤسسة', policyHint: 'يضبطها مسؤول تقنية المعلومات عبر Chrome. تُطبَّق في هذا المتصفح ولا يمكن تغييرها من هنا.',
    orgSet: 'حددته مؤسستك', orgOffSection: 'أوقفت مؤسستك هذه الميزة.', polEnabled: 'وكيل المتصفح', polOff: 'متوقف', polAllow: 'هذه المواقع فقط', polBlock: 'مواقع محظورة', polFeatures: 'ميزات متوقفة', polReviewer: 'المراجع المستقل إلزامي', polAudit: 'يُرسل النشاط إلى', polAuditOk: 'محدَّث', polAuditWait: '{n} إدخالًا بانتظار الإرسال (تعذّر الوصول)', polAuditBad: 'غير مستخدم: يجب أن يكون https', polRaw: 'السياسة كاملة', polIgnored: 'غير معروفة، تم تجاهلها', readOnly: 'مواقع للقراءة فقط', readOnlyHint: 'يستطيع الوكيل فتح هذه المواقع وقراءتها والتنقل فيها، لكنه لا يغيّر فيها شيئًا أبدًا: لا كتابة ولا نماذج ولا رفع ملفات ولا أزرار حفظ أو إرسال أو حذف. موقع في كل سطر، والنطاقات الفرعية مشمولة.',
    mic: 'الوصول إلى الميكروفون لسرد سير العمل', micBtn: 'السماح بالميكروفون', micOk: 'تم السماح بالميكروفون. يمكنك إغلاق هذا التبويب.',
    save: 'حفظ', saved: 'تم الحفظ ✓',
    remote: 'خوادم MCP البعيدة', remoteHint: 'تُعرض أدوات هذه الخوادم (Streamable HTTP) على الوكيل، وكل استدعاء يطلب إذن REMOTE_MCP ما لم تسمح للخادم دائمًا.',
    srvName: 'الاسم', srvUrl: 'الرابط (https://…/mcp)', srvAuth: 'ترويسة Authorization (اختياري)', add: 'إضافة خادم', remove: 'حذف', noServers: 'لا توجد خوادم MCP بعيدة.',
  },
};
const tr = (k) => (L[currentLang()] || L.en)[k] ?? L.en[k] ?? k;

const MODELS = [
  ['claude-opus-5-5', 'Claude Opus 5.5 — recommended'], ['claude-opus-5', 'Claude Opus 5'], ['claude-fable-5-1', 'Claude Fable 5.1 — most capable'],
  ['claude-sonnet-5', 'Claude Sonnet 5'], ['claude-sonnet-5[advisor]', 'Claude Sonnet 5 + Opus 5.5 advisor — economical'], ['claude-haiku-4-5', 'Claude Haiku 4.5'],
  ['claude-opus-5[fast]', 'Claude Opus 5 [fast] — Quick Mode'], ['claude-opus-5-5[fast]', 'Claude Opus 5.5 [fast] — Quick Mode'],
];

function field(label, input) { return el('label', { class: 'field' }, el('span', {}, label), input); }
function check(label, input) {
  return el('label', { class: 'check' }, input, el('span', {}, label), input.disabled ? el('small', { class: 'org-lock' }, tr('orgSet')) : null);
}
/** A setting the organization's policy decides: shown with its forced value and not editable. */
function lockIf(s, key, input) { if ((s.locked || []).includes(key)) { input.disabled = true; input.checked = !!s[key]; } return input; }
function select(opts, value) { const s = el('select', {}, ...opts.map(([v, l]) => el('option', { value: v }, l))); s.value = value; return s; }

async function render() {
  const s = await send('get_settings');
  setLanguage(s.language);
  document.documentElement.dataset.theme = s.theme || 'dark';
  document.title = `${t('appName')} — ${t('settings')}`;
  $('#title').textContent = t('appName');
  $('#subtitle').textContent = tr('subtitle');
  const policy = await send('get_policy');
  const app = $('#app');
  app.replaceChildren();

  if (location.hash === '#mic') {
    const note = el('p', { class: 'muted' });
    app.append(el('section', { class: 'card', id: 'mic' }, el('h2', {}, tr('mic')),
      el('button', { class: 'btn primary', onclick: async () => {
        try { const st = await navigator.mediaDevices.getUserMedia({ audio: true }); st.getTracks().forEach((x) => x.stop()); note.textContent = tr('micOk'); } catch (e) { note.textContent = e.message; }
      } }, tr('micBtn')), note));
  }

  // Account: an INFERA Agent account is the only way to use the extension.
  const auth = await send('auth_status');
  const errA = el('span', { class: 'saved', style: 'color:var(--danger)' });
  const acc = auth.account || {};
  const inferaBlock = auth.infera
    ? el('div', {},
      el('div', { class: 'pill ok' }, `${tr('signedIn')}: ${acc.displayName || acc.email || ''}${acc.organizationName ? ` · ${acc.organizationName}` : ''}`),
      el('div', { class: 'muted', style: 'font-size:12.5px;margin-top:4px;direction:ltr;text-align:start' }, auth.server),
      auth.credits !== null && auth.credits !== undefined ? el('div', { class: 'muted', style: 'font-size:12.5px;margin-top:4px' }, `${t('credits')}: ${Number(auth.credits).toFixed(2)} ${auth.currency || ''}`) : null,
      auth.block ? el('p', { class: 'badge warn', style: 'margin-top:8px' }, t(auth.block === 'monthly_cap' ? 'blockCap' : auth.block === 'consent_required' ? 'blockConsent' : 'blockCredits')) : null,
      el('div', { class: 'actions' }, el('button', { class: 'btn', onclick: async () => { await send('sign_out'); render(); } }, tr('signOut'))))
    : el('div', {},
      el('div', { class: 'actions' }, el('button', { class: 'btn primary', onclick: async () => {
        errA.textContent = '';
        try { await send('infera_sign_in'); render(); }
        catch (e) { errA.textContent = e.message; }
      } }, t('signIn')), errA));

  const team = await send('org_policy').catch(() => null);
  app.append(el('section', { class: 'card', id: 'account' },
    el('h2', {}, tr('account')), el('p', { class: 'muted' }, tr('accountHint')),
    inferaBlock,
    team?.orgs?.length ? el('p', { class: 'muted', id: 'teamPolicy' }, tr('teamRules').replace('{orgs}', team.orgs.join(', ')).replace('{n}', team.blocklist?.length || 0)
      + (team.memberDailyCap ? ` ${tr('teamCap').replace('{cap}', team.memberDailyCap)}` : '') + (team.blocked ? ` ${tr('teamOff')}` : '')) : null));

  // Models & performance: an operating mode picks the model for each task; or choose one model.
  const MODE_IC = { auto: 'brain', fast: 'bolt', balanced: 'gem', power: 'star' };
  const opNow = ['auto', 'fast', 'balanced', 'power'].includes(s.operatingMode) ? s.operatingMode : 'manual';
  const savedM = el('span', { class: 'saved' });
  const setOp = async (patch) => { await send('update_settings', { patch }); savedM.textContent = tr('saved'); render(); };
  const themeSel = select([['dark', t('theme_dark')], ['light', t('theme_light')], ['auto', t('theme_auto')]], s.theme || 'dark');
  themeSel.addEventListener('change', () => setOp({ theme: themeSel.value }));
  app.append(el('section', { class: 'card', id: 'models' },
    el('h2', {}, tr('modelsTitle')), el('p', { class: 'muted' }, tr('modelsHint')),
    el('b', { class: 'sub-h' }, t('opModes')),
    el('div', { class: 'op-grid' }, ...['auto', 'fast', 'balanced', 'power'].map((m) => el('button', { class: `op-card${opNow === m ? ' on' : ''}`, 'data-op': m, onclick: () => setOp({ operatingMode: m }) },
      icon(MODE_IC[m], { size: 22 }), el('b', {}, t(`op_${m}`)), el('span', {}, t(`op_${m}_d`))))),
    el('b', { class: 'sub-h' }, tr('chooseModel')),
    el('div', { class: 'model-list' }, ...MODELS.map(([id, label]) => el('button', { class: `model-row${opNow === 'manual' && s.model === id ? ' on' : ''}`, 'data-model': id, onclick: () => setOp({ model: id, operatingMode: 'manual' }) },
      icon(/opus|fable/.test(id) ? 'star' : /haiku/.test(id) ? 'bolt' : 'gem', { size: 16 }), el('span', { class: 'grow' }, label), el('i', { class: 'radio' })))),
    el('div', { class: 'fields', style: 'margin-top:14px' }, field(t('theme'), themeSel)),
    savedM));

  // Behaviour
  const model = select(MODELS, s.model);
  const effort = select([['low', 'low'], ['medium', 'medium'], ['high', 'high'], ['xhigh', 'xhigh'], ['max', 'max']], s.effort);
  const modes = ['ask', 'auto', 'follow_a_plan', 'skip_all_permission_checks'].filter((m) => !(policy.disableSkipAllApprovals && m === 'skip_all_permission_checks'));
  const mode = select(modes.map((m) => [m, t(MODE_LABEL[m])]), s.permissionMode);
  const lang = select([['auto', 'Auto / تلقائي'], ['ar', 'العربية'], ['en', 'English']], s.language);
  const safety = el('input', { type: 'checkbox', checked: s.safetyChecker ? true : undefined });
  const notif = el('input', { type: 'checkbox', checked: s.notifications ? true : undefined });
  const sound = el('input', { type: 'checkbox', checked: s.sound ? true : undefined });
  const web = lockIf(s, 'webResearch', el('input', { type: 'checkbox', checked: s.webResearch !== false ? true : undefined }));
  const mem = lockIf(s, 'memory', el('input', { type: 'checkbox', checked: s.memory !== false ? true : undefined }));
  const tabsAll = lockIf(s, 'allTabsAccess', el('input', { type: 'checkbox', checked: s.allTabsAccess !== false ? true : undefined }));
  const sync = el('input', { type: 'checkbox', checked: s.syncHistory !== false ? true : undefined });
  const remote = lockIf(s, 'remoteTasks', el('input', { type: 'checkbox', checked: s.remoteTasks !== false ? true : undefined }));
  const reviewer = lockIf(s, 'reviewer', el('input', { type: 'checkbox', checked: s.reviewer !== false ? true : undefined }));
  const savedB = el('span', { class: 'saved' });
  app.append(el('section', { class: 'card', id: 'behaviour' },
    el('h2', {}, tr('behaviour')), el('p', { class: 'muted' }, tr('behaviourHint')),
    el('div', { class: 'fields' }, field(tr('model'), model), field(tr('effort'), effort), field(tr('mode'), mode), field(tr('language'), lang)),
    el('div', { style: 'display:grid;gap:8px;margin-top:12px' }, check(tr('safety'), safety), check(tr('notif'), notif), check(tr('sound'), sound), check(tr('web'), web), check(tr('memoryOn'), mem), check(tr('allTabs'), tabsAll), check(tr('sync'), sync), check(tr('remoteTasks'), remote), check(tr('reviewerOn'), reviewer)),
    el('div', { class: 'actions' }, el('button', { class: 'btn primary', onclick: async () => {
      await send('update_settings', { patch: { ...(model.value !== s.model ? { model: model.value, operatingMode: 'manual' } : {}), effort: effort.value, permissionMode: mode.value, language: lang.value, safetyChecker: safety.checked, notifications: notif.checked, sound: sound.checked, webResearch: web.checked, memory: mem.checked, allTabsAccess: tabsAll.checked, syncHistory: sync.checked, remoteTasks: remote.checked, reviewer: reviewer.checked } });
      savedB.textContent = tr('saved');
      if (lang.value !== s.language) render();
    } }, tr('save')), savedB)));

  // Voice control
  const vReplies = el('input', { type: 'checkbox', checked: s.voiceReplies ? true : undefined });
  const vHands = el('input', { type: 'checkbox', checked: s.voiceHandsFree ? true : undefined });
  const vAuto = el('input', { type: 'checkbox', checked: s.voiceAutoSend !== false ? true : undefined });
  const savedV = el('span', { class: 'saved' });
  app.append(s.voice === false ? el('section', { class: 'card', id: 'voice' }, el('h2', {}, tr('voiceTitle')), el('p', { class: 'muted org-off' }, tr('orgOffSection'))) : el('section', { class: 'card', id: 'voice' },
    el('h2', {}, tr('voiceTitle')), el('p', { class: 'muted' }, tr('voiceHint')),
    el('div', { style: 'display:grid;gap:8px' }, check(tr('voiceAuto'), vAuto), check(tr('voiceReplies'), vReplies), check(tr('voiceHands'), vHands)),
    el('p', { class: 'muted', style: 'font-size:12.5px;margin:12px 0 0' }, tr('voicePrivacy')),
    el('div', { class: 'actions' },
      el('button', { class: 'btn', onclick: async () => { try { const st = await navigator.mediaDevices.getUserMedia({ audio: true }); st.getTracks().forEach((x) => x.stop()); savedV.textContent = tr('micOk'); } catch (e) { savedV.textContent = e.message; } } }, tr('micBtn')),
      el('button', { class: 'btn primary', onclick: async () => {
        await send('update_settings', { patch: { voiceReplies: vReplies.checked, voiceHandsFree: vHands.checked && vReplies.checked, voiceAutoSend: vAuto.checked } });
        savedV.textContent = tr('saved');
      } }, tr('save')), savedV)));

  // Long-term memory
  const memories = await send('list_memory');
  const memRow = (m) => el('tr', {},
    el('td', {}, m.pinned ? el('span', { title: tr('pinned') }, '★ ') : null, String(m.topic || '').startsWith('site:') ? el('b', {}, `🧭 ${m.topic.slice(5)}: `) : null, m.text, m.topic && !String(m.topic).startsWith('site:') ? el('span', { class: 'muted' }, ` · ${m.topic}`) : null, m.source === 'app' ? el('span', { class: 'muted' }, ` · ${tr('fromApp')}`) : null),
    el('td', { class: 'muted', style: 'white-space:nowrap' }, new Date(m.updatedAt || m.createdAt).toLocaleDateString()),
    el('td', {}, el('button', { class: 'btn', onclick: async () => { await send('forget_memory', { id: m.id }); render(); } }, tr('remove'))));
  const memBody = el('tbody', {}, ...memories.slice(0, 200).map(memRow));
  const memFilter = el('input', { type: 'search', placeholder: tr('memorySearch'), style: 'width:100%;margin:8px 0', oninput: () => {
    const q = memFilter.value.trim().toLowerCase();
    memBody.replaceChildren(...memories.filter((m) => !q || `${m.text} ${m.topic || ''}`.toLowerCase().includes(q)).slice(0, 200).map(memRow));
  } });
  app.append(el('section', { class: 'card', id: 'memory' },
    el('h2', {}, tr('memory')), el('p', { class: 'muted' }, tr('memoryHint')),
    memories.length ? el('p', { class: 'muted' }, tr('memoryCount').replace('{n}', memories.length).replace('{max}', 2000)) : null,
    memories.length > 5 ? memFilter : null,
    memories.length
      ? el('table', {}, memBody)
      : el('p', { class: 'muted' }, tr('noMemory')),
    memories.length ? el('div', { class: 'actions' }, el('button', { class: 'btn', onclick: async () => { if (confirm(tr('clearMemoryQ'))) { await send('clear_memory'); render(); } } }, tr('clearMemory'))) : null));

  // Activity log (this browser only)
  const acts = await send('activity_list', { limit: 5000 });
  const verdict = el('p', { class: 'chain-verdict', id: 'activityVerdict', role: 'status' });
  const actRows = acts.slice(-25).reverse().map((a) => el('tr', {},
    el('td', { class: 'muted', style: 'white-space:nowrap' }, new Date(a.at).toLocaleString(currentLang())),
    el('td', {}, a.task || ''), el('td', {}, `${a.kind}: ${a.action || ''}`), el('td', { style: 'direction:ltr' }, a.site || ''),
    el('td', {}, el('span', { class: `pill ${a.result === 'ok' || a.result === 'once' || a.result === 'always' ? 'ok' : 'bad'}` }, a.result || ''))));
  app.append(el('section', { class: 'card', id: 'activity' },
    el('h2', {}, tr('activity')), el('p', { class: 'muted' }, tr('activityHint').replace('{n}', acts.length)),
    acts.length ? el('table', {}, el('tbody', {}, ...actRows)) : el('p', { class: 'muted' }, tr('none')),
    el('div', { class: 'actions' },
      el('button', { class: 'btn', id: 'activityExport', disabled: acts.length ? undefined : true, onclick: async () => {
        const csv = await send('activity_csv');
        const a = el('a', { href: URL.createObjectURL(new Blob([csv], { type: 'text/csv' })), download: `infera-activity-${new Date().toISOString().slice(0, 10)}.csv` });
        document.body.append(a); a.click(); setTimeout(() => a.remove(), 500);
      } }, tr('activityExport')),
      el('button', { class: 'btn', id: 'activityVerify', disabled: acts.length ? undefined : true, onclick: async () => {
        const v = await send('activity_verify');
        verdict.className = `chain-verdict ${v.ok ? 'ok' : 'bad'}`;
        verdict.textContent = v.ok
          ? tr('chainOk').replace('{n}', v.checked).replace('{from}', v.from ?? '-').replace('{to}', v.to ?? '-') + (v.unsealed ? ` ${tr('chainUnsealed').replace('{n}', v.unsealed)}` : '')
          : tr(v.reason === 'missing' ? 'chainMissing' : v.reason === 'order' ? 'chainOrder' : 'chainChanged').replace('{seq}', v.brokenAt);
      } }, tr('activityVerify')),
      el('button', { class: 'btn danger', disabled: acts.length ? undefined : true, onclick: async () => { if (confirm(tr('activityClearQ'))) { await send('activity_clear'); render(); } } }, tr('activityClear'))),
    verdict));

  // Approved sites
  const perms = await send('list_permissions');
  const tbody = el('tbody', {}, ...perms.map((p) => el('tr', {},
    el('td', {}, p.scope?.netloc || '?'),
    el('td', {}, new Date(p.createdAt).toLocaleString(currentLang())),
    el('td', {}, el('span', { class: `pill ${p.valid ? 'ok' : 'bad'}` }, p.valid ? tr('valid') : tr('tampered'))),
    el('td', {}, el('button', { class: 'btn small danger', onclick: async () => { await send('revoke_permission', { id: p.id }); render(); } }, tr('revoke'))))));
  app.append(el('section', { class: 'card', id: 'sites' },
    el('h2', {}, tr('sites')), el('p', { class: 'muted' }, tr('sitesHint')),
    perms.length ? el('table', {}, el('thead', {}, el('tr', {}, el('th', {}, tr('site')), el('th', {}, tr('since')), el('th', {}, tr('status')), el('th', {}))), tbody) : el('p', { class: 'muted' }, tr('none')),
    perms.length ? el('div', { class: 'actions' }, el('button', { class: 'btn danger', onclick: async () => { await send('revoke_all_permissions'); render(); } }, tr('revokeAll'))) : null));

  // Blocklist
  const bl = el('textarea', { rows: 4, placeholder: 'example.com' }, (s.userBlocklist || []).join('\n'));
  const savedC = el('span', { class: 'saved' });
  app.append(el('section', { class: 'card', id: 'blocklist' },
    el('h2', {}, tr('blocklist')), el('p', { class: 'muted' }, tr('blocklistHint')), bl,
    el('div', { class: 'actions' }, el('button', { class: 'btn primary', onclick: async () => {
      await send('update_settings', { patch: { userBlocklist: bl.value.split(/\s+/).map((x) => x.trim().toLowerCase()).filter(Boolean) } });
      savedC.textContent = tr('saved');
    } }, tr('save')), savedC)));

  // Read-only sites: the agent reads, never changes. The organization's list is shown, not editable.
  const ro = el('textarea', { rows: 4, placeholder: 'crm.example.com', id: 'readOnlyInput' }, (s.readOnlySites || []).join('\n'));
  const savedR = el('span', { class: 'saved' });
  const orgRo = Array.isArray(policy.readOnlySites) ? policy.readOnlySites : [];
  app.append(el('section', { class: 'card', id: 'readonly' },
    el('h2', {}, tr('readOnly')), el('p', { class: 'muted' }, tr('readOnlyHint')),
    orgRo.length ? el('p', { class: 'org-list' }, el('small', { class: 'org-lock' }, tr('orgSet')), ' ', el('span', { style: 'direction:ltr' }, orgRo.join(', '))) : null,
    ro,
    el('div', { class: 'actions' }, el('button', { class: 'btn primary', id: 'readOnlySave', onclick: async () => {
      await send('update_settings', { patch: { readOnlySites: ro.value.split(/\s+/).map((x) => x.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '')).filter(Boolean) } });
      savedR.textContent = tr('saved');
    } }, tr('save')), savedR)));

  // Connections
  const ns = await send('native_status');
  const rs = await send('relay_status');
  const relayUrl = el('input', { value: s.relayUrl, placeholder: 'wss://bridge.infera.ai/ws', disabled: policy.relayUrl ? true : undefined });
  const relayOn = el('input', { type: 'checkbox', checked: s.relayEnabled ? true : undefined });
  const classifier = el('input', { value: s.remoteDomainClassifier, placeholder: 'https://api.infera.ai/domain_info?domain={domain}' });
  const savedD = el('span', { class: 'saved' });
  app.append(el('section', { class: 'card', id: 'connections' },
    el('h2', {}, tr('connections')),
    el('div', { class: 'row', style: 'justify-content:space-between;flex-wrap:wrap' },
      el('div', {}, el('div', {}, tr('native')), el('span', { class: `pill ${ns.state === 'connected' ? 'ok' : 'bad'}` }, `${ns.state}${ns.host ? ' — ' + ns.host : ''}`),
        ns.lastError && ns.state !== 'connected' ? el('div', { class: 'muted', style: 'font-size:12px' }, ns.lastError) : null,
        ns.clients?.length ? el('div', { class: 'muted', style: 'font-size:12px' }, `MCP clients: ${ns.clients.map((c) => c.id).join(', ')}`) : null),
      el('button', { class: 'btn', onclick: async () => { await send('native_reconnect'); render(); } }, tr('reconnect'))),
    el('p', { class: 'muted', style: 'margin:12px 0 0' }, tr('nativeHelp')),
    el('pre', { class: 'cmd' }, `cd native-host && npm install\nnode install.js --extension-id ${chrome.runtime.id}\n# then in your MCP client (e.g. Claude Code / Infera Code):\n#   claude mcp add infera-in-chrome -- node <path>/native-host/infera-mcp-server.js`),
    el('div', { class: 'fields', style: 'margin-top:14px' }, field(tr('relayUrl'), relayUrl), field(tr('classifier'), classifier)),
    el('div', { style: 'margin-top:8px' }, check(tr('relayOn'), relayOn), el('span', { class: `pill ${rs.state === 'connected' ? 'ok' : ''}` }, `${tr('relay')}: ${rs.state}`)),
    el('div', { class: 'actions' }, el('button', { class: 'btn primary', onclick: async () => {
      await send('update_settings', { patch: { relayUrl: relayUrl.value.trim(), relayEnabled: relayOn.checked, remoteDomainClassifier: classifier.value.trim() } });
      savedD.textContent = tr('saved');
    } }, tr('save')), savedD)));

  // Remote MCP servers
  const servers = await send('list_mcp_servers');
  const sName = el('input', { placeholder: 'crm' });
  const sUrl = el('input', { placeholder: 'https://mcp.example.com/mcp' });
  const sAuth = el('input', { type: 'password', placeholder: 'Bearer …', autocomplete: 'off' });
  app.append(el('section', { class: 'card', id: 'mcp' },
    el('h2', {}, tr('remote')), el('p', { class: 'muted' }, tr('remoteHint')),
    servers.length ? el('table', {}, el('tbody', {}, ...servers.map((sv) => el('tr', {},
      el('td', {}, sv.name), el('td', { style: 'direction:ltr' }, sv.url),
      el('td', {}, el('button', { class: 'btn small danger', onclick: async () => { await send('delete_mcp_server', { id: sv.id }); render(); } }, tr('remove'))))))) : el('p', { class: 'muted' }, tr('noServers')),
    el('div', { class: 'fields', style: 'margin-top:12px' }, field(tr('srvName'), sName), field(tr('srvUrl'), sUrl), field(tr('srvAuth'), sAuth)),
    el('div', { class: 'actions' }, el('button', { class: 'btn primary', onclick: async () => {
      try { await send('save_mcp_server', { server: { name: sName.value, url: sUrl.value, headers: sAuth.value.trim() ? { authorization: sAuth.value.trim() } : {} } }); render(); } catch (e) { alert(e.message); }
    } }, tr('add')))));

  // Policy: shown only where an IT administrator deploys the extension with managed settings.
  const keys = Object.keys(policy || {});
  if (keys.length) {
    const audit = policy.auditUrl ? await send('audit_status').catch(() => null) : null;
    const row = (k, v) => el('tr', {}, el('th', {}, k), el('td', { style: 'direction:ltr;text-align:start' }, v));
    const list = (a) => (Array.isArray(a) && a.length ? a.join(', ') : '—');
    const auditNote = !audit ? '' : !audit.url ? tr('polAuditBad') : audit.error ? tr('polAuditWait').replace('{n}', audit.waiting) : tr('polAuditOk');
    app.append(el('section', { class: 'card', id: 'policy' },
      el('h2', {}, tr('policy')), el('p', { class: 'muted' }, tr('policyHint')),
      el('table', { class: 'policy-table' }, el('tbody', {},
        policy.enabled === false ? row(tr('polEnabled'), tr('polOff')) : null,
        policy.allowlist?.length ? row(tr('polAllow'), list(policy.allowlist)) : null,
        policy.blocklist?.length ? row(tr('polBlock'), list(policy.blocklist)) : null,
        policy.readOnlySites?.length ? row(tr('readOnly'), list(policy.readOnlySites)) : null,
        policy.disabledFeatures?.length ? row(tr('polFeatures'), [list(policy.disabledFeatures.filter((f) => f in FEATURE_SETTING)),
          ...policy.disabledFeatures.filter((f) => !(f in FEATURE_SETTING)).map((f) => ` · ${tr('polIgnored')}: ${f}`)].join('')) : null,
        policy.requireReviewer ? row(tr('polReviewer'), '✓') : null,
        policy.defaultPermissionMode ? row(tr('mode'), policy.defaultPermissionMode) : null,
        policy.auditUrl ? row(tr('polAudit'), `${policy.auditUrl}${auditNote ? ` · ${auditNote}` : ''}`) : null)),
      el('details', { style: 'margin-top:10px' }, el('summary', { class: 'muted' }, tr('polRaw')), el('pre', { class: 'cmd' }, JSON.stringify(policy, null, 2)))));
  }

  // About and legal: the registered company behind the extension (UK trading disclosures).
  const link = (href, text) => el('a', { href, target: '_blank', rel: 'noopener' }, text);
  const mail = (addr) => link(`mailto:${addr}`, addr);
  app.append(el('section', { class: 'card', id: 'about' },
    el('h2', {}, tr('about')), el('p', { class: 'muted' }, tr('aboutHint')),
    el('p', {}, companyLine(currentLang())),
    el('p', { class: 'muted', id: 'icoReg' }, link(COMPANY.ico.url, icoLine(currentLang()))),
    el('p', {}, link(COMPANY.privacyUrl, tr('privacyPolicy')), ' · ', link(COMPANY.termsUrl, tr('terms')), ' · ', link(COMPANY.website, COMPANY.website.replace('https://', ''))),
    el('p', { class: 'muted' }, `${tr('supportMail')}: `, mail(COMPANY.emails.support), ' · ', `${tr('privacyMail')}: `, mail(COMPANY.emails.privacy)),
    el('p', { class: 'muted', style: 'font-size:12px' }, tr('ico')),
    el('p', { class: 'muted', style: 'font-size:12px;margin:10px 0 0' }, `Extension ID: ${chrome.runtime.id} · v${chrome.runtime.getManifest().version}`)));

  // Section navigation (built from the sections on the page, so it always matches them).
  const NAV_IC = { mic: 'mic', voice: 'mic', activity: 'history', account: 'user', models: 'brain', behaviour: 'settings', memory: 'memory', sites: 'shield', blocklist: 'x', readonly: 'eye', connections: 'plug', mcp: 'layers', policy: 'shield', about: 'info' };
  const nav = $('#nav');
  nav.replaceChildren(...[...app.querySelectorAll('section.card[id]')].map((sec) => el('a', { href: `#${sec.id}`, class: 'nav-link', onclick: (e) => { e.preventDefault(); sec.scrollIntoView({ behavior: 'smooth', block: 'start' }); nav.querySelectorAll('a').forEach((a) => a.classList.toggle('on', a === e.currentTarget)); } },
    icon(NAV_IC[sec.id] || 'info', { size: 16 }), el('span', {}, sec.querySelector('h2')?.textContent || sec.id))));
}

render();
