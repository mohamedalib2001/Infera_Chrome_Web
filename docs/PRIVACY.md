# Privacy Policy — Infera Agent for Chrome
# سياسة الخصوصية — إنفرا إيجنت للمتصفح

_Last updated: 22 October 2026 — آخر تحديث: 22 أكتوبر 2026_

This policy covers the browser extension **Infera Agent Web** (formerly Infera Agent for Chrome). It is part of the Infera Agent
service. The full service policy is published at **https://inferaagent.com/privacy**: its section 11a
covers this extension, and the rest (account, billing, security, cookies) applies to it too. If the two
ever differ, the published service policy prevails.

## 1. Who we are (the controller)

**Infera Engine Ltd** is a private company limited by shares, registered in England and Wales under
company number **17520775**. Its registered office is at 128 City Road, London EC1V 2NX, United
Kingdom. It develops, publishes and operates Infera Agent and this extension, and is the controller of
your personal data under the UK GDPR and the Data Protection Act 2018. It is registered with the UK
Information Commissioner's Office (ICO) as a data controller under registration reference **ZC275369**
([public register entry](https://ico.org.uk/ESDWebPages/Entry/ZC275369)).

* Privacy and data requests: **privacy@inferaengine.com**
* Support: support@inferaengine.com · Security reports: security@inferaengine.com
* Website: https://inferaengine.com · Service: https://inferaagent.com

## 2. What the extension handles, and why

The extension is a browsing agent. It carries out the tasks you ask for, in your own browser, and works
only when you are signed in to your Infera Agent account. It never runs in the background without a task
you asked for or scheduled yourself.

| Data | When | Why | Legal basis (UK GDPR art. 6) |
| --- | --- | --- | --- |
| Your request and the conversation | Every task | To understand and carry out the task | Contract |
| Screenshots, text and structure of the tabs the agent works on; their titles and URLs | While the agent works on them | To see the page and act on it | Contract |
| The list of all open tabs (titles, URLs) | Only when you ask, with "Whole browser" on | To close, sort or take over tabs for you | Contract |
| Console messages and network-request metadata, with authentication values redacted | Only when you ask | To diagnose a page for you | Contract |
| Files you attach | When you attach them | To read them or upload them into a page for you | Contract |
| Account details (name, email, credit balance) via OAuth sign-in | At sign-in | To identify you and charge the work to your credits | Contract |
| Tokens, model and amount of each request, with the task name | Every request | Billing and your cost log | Contract; legal obligation (accounting) |
| Conversations (text and every step, without screenshots or attached files) | Saved in your account unless you turn this off | So your history follows you to every device | Contract (at your request) |
| Site guides: short notes on how a website works (menus, steps, field formats), saved by the agent after a task, without personal data | After a task on a site | To do the next task on that site faster and more reliably | Contract (at your request) |
| Long-term memory (up to 2,000 items you asked the agent to remember) | When you or the agent save one | To use your preferences in later tasks | Contract (at your request) |
| Tasks you send from your account to this browser (the request, start page, status and final answer) | When you send one from the app or a phone | To run it in your browser and show you the result | Contract (at your request) |
| Your team's browser-agent rules (on/off, blocked sites, daily limit), when you work in someone's team | Every 15 minutes | To apply the rules the account owner set | Legitimate interest (the account owner's) |
| Your voice, when you use voice control | Only while the microphone is on | To turn speech into the text of your request. It is recognised on your device when Chrome has the language; otherwise Chrome sends the audio to Google's speech service. Only the text reaches us | Contract (at your request) |
| Security signals (refused actions, suspected prompt injection) | When they happen | Safety of the service and of your accounts | Legitimate interest |

Screenshots sent to the model have password, card, one-time-code and ID fields painted over first.
The activity log (each action, approval and replay step, with the site and result) stays on your device:
it is never sent to us, holds the last 5,000 entries, and you can export or clear it in Settings.
Where your organization's IT administrator sets the `auditUrl` policy, the same entries are also sent
to your organization's own server, never to us; your organization is the controller of that copy, and
Settings shows the endpoint under "Organization policy".

Watchers you set up are kept on your device. Each check opens the page in a minimized window of your
own browser and compares its text there; nothing is sent to us for a check. Only when a watcher's
condition is met and its action is to run a task does the agent start, like any task you ask for.

Memory never stores passwords, one-time codes, card numbers or keys: both the extension and our server
refuse them. Very long tasks have their older steps summarised on the server so the task can continue,
and that summary is saved with the conversation.

## 3. Where the data goes (processors and international transfers)

* **Infera Agent servers:** the extension talks only to inferaagent.com. Our servers run at Hetzner
  Online GmbH in Germany (European Union). Your conversations, memory and cost log are stored there.
* **Anthropic, PBC (United States)** provides the AI models. The content needed for each step of a task
  is sent to it through our servers. Under its commercial terms, API inputs are not used to train its
  models, and they may be kept for a limited time for safety and abuse prevention.

Transfers outside the UK rely on UK adequacy regulations or on appropriate safeguards, such as the UK
International Data Transfer Agreement or the UK Addendum to the EU Standard Contractual Clauses. You can
ask privacy@inferaengine.com for details.

## 4. What stays on your device

These are kept in the browser's local storage and deleted when you remove the extension:

* settings and approved sites (signed so they can't be tampered with);
* shortcuts and scheduled tasks;
* a copy of your memory and conversation history, with a small picture of the last screen of each task
  for the task history (this picture is never sent to our servers);
* how recent tasks ended in each operating mode (done or failed), so the Auto mode can pick the right
  model.

## 5. How long we keep it

Conversations and memory saved in your account are kept until you delete them, or as set by your
account's data-retention setting. You can do any of these in the extension's Settings:

* delete one conversation;
* delete one memory or all of them;
* stop saving conversations to your account.

When you delete your account, its data is deleted within 30 days and leaves backups as their cycle
expires. Billing records are kept as long as UK accounting and tax law requires.

## 6. Chrome Web Store Limited Use

The extension's use of information received from Chrome follows the
[Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq),
including the **Limited Use** requirements:

* We use the data only to provide the extension's single purpose (carrying out the browsing tasks you
  ask for) and the features you see.
* We do not sell it.
* We do not use or transfer it for advertising, for creditworthiness or lending decisions, or for any
  purpose unrelated to that single purpose.
* Humans do not read it, except with your consent, for security purposes, or to comply with the law.

## 7. Your rights

Under the UK GDPR you have these rights:

* access your data and get a copy in a portable format;
* have it corrected or erased;
* restrict or object to some processing;
* withdraw consent where we rely on it.

Most of this is in Settings, or write to **privacy@inferaengine.com**; we answer within one month. You
also have the right to complain to the UK **Information Commissioner's Office** (ico.org.uk, 0303 123
1113). We'd appreciate the chance to resolve your concern first.

The extension makes no decisions about you that have legal or similarly significant effects. The agent
acts only on the tasks you give it, and asks you before sensitive actions.

## 8. Security

* Connections are encrypted (HTTPS).
* The model provider's key stays on our servers and never reaches the browser.
* Screenshots and attached files are not stored on our servers.
* Payments, purchases, card numbers and identity documents are never handled by the agent.
* Banking and other high-risk sites are blocked by default.
* Text from web pages is treated as untrusted data, never as instructions.

## 9. Children

The service is not directed at people under 18, and we don't knowingly collect their data.

## 10. Changes

We will publish any change here and in the service policy, and tell you in the extension or by email
before a material change takes effect.

---

## ملخص بالعربية

**المسؤول عن البيانات:** شركة **Infera Engine Ltd**، شركة خاصة محدودة بالأسهم مسجّلة في إنجلترا وويلز
برقم الشركة **17520775**، ومقرها المسجّل في 128 City Road, London EC1V 2NX, United Kingdom. تطوّر
الشركة إنفرا إيجنت وتنشر هذه الإضافة وتشغّلها، وفق اللائحة العامة لحماية البيانات في المملكة المتحدة
(UK GDPR) وقانون حماية البيانات لعام 2018، ومسجّلة لدى مكتب مفوّض المعلومات (ICO) كجهة متحكّمة في
البيانات برقم التسجيل **ZC275369**. للخصوصية وطلبات البيانات: **privacy@inferaengine.com**.

تنفّذ الإضافة المهام التي تطلبها فقط، ولا تعمل في الخلفية دون مهمة منك.

**ما تُرسله لتنفيذ مهمتك:**

* نص طلبك، ولقطات الشاشة ونص التبويبات التي يعمل عليها الوكيل وعناوينها.
* عند طلبك فقط: قائمة كل التبويبات، ورسائل console وطلبات الشبكة مع إخفاء قيم المصادقة.
* الملفات التي ترفقها.

تمر هذه البيانات عبر خوادمنا في ألمانيا إلى مزوّد النماذج Anthropic في الولايات المتحدة لتنفيذ المهمة
فقط، مع ضمانات النقل الدولي المناسبة.

**ما يُحفظ في حسابك:**

* المحادثات، دون لقطات الشاشة والملفات.
* ملخّصات المهام الطويلة.
* الذاكرة الدائمة: حتى 2000 عنصر، ولا تُحفظ فيها كلمات المرور أو الرموز أو أرقام البطاقات أبدًا.
* سجل التكاليف.

تبقى حتى تحذفها أو حسب إعداد الاحتفاظ في حسابك، ويمكنك حذفها أو إيقاف الحفظ من الإعدادات.

**ما لا نفعله:** لا نبيع البيانات، ولا نستخدمها للإعلان أو لتقييم الجدارة الائتمانية. نلتزم بسياسة
بيانات المستخدم في سوق Chrome الإلكتروني، بما فيها متطلبات «الاستخدام المحدود».

**حقوقك:** يحق لك الاطلاع على بياناتك ونسخها وتصحيحها وحذفها، والاعتراض على بعض المعالجة أو تقييدها.
نرد خلال شهر. ويحق لك تقديم شكوى إلى مكتب مفوّض المعلومات في المملكة المتحدة (ICO) على ico.org.uk.

النص الكامل للسياسة على https://inferaagent.com/privacy (القسم 11أ).
