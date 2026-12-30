# Infera Agent Web 2.8 — technical report

Infera Engine Ltd, London · 30 December 2026 · extension version 2.8.0

Phase D, enterprise trust, step 4: an organization's IT administrator controls the extension
through Chrome's own policy for extensions (Google Admin console, Group Policy, configuration
profiles or a policy file). The full guide is in `docs/ENTERPRISE.md`.

## Organization policy (`background/storage.js`, `managed_schema.json`)

* **`disabledFeatures`** turns features off for everyone: voice, tasks sent from the account,
  helper agents, developer tools, memory, web research, whole-browser access, workflow import.
  The setting is forced off wherever it is read (the agent's tools, the side panel, Settings).
* **`requireReviewer`**: the independent reviewer always checks multi-step tasks.
* Settings the policy decides are locked in Settings and marked "Set by your organization", and are
  never saved as the person's own choice, so lifting the policy restores what the person had.
* Unknown feature names are ignored and shown as such. The schema accepts any name on purpose:
  with a fixed list, Chrome drops the whole `disabledFeatures` value when one name is mistyped,
  which the new test caught.

## Activity sent to the company's audit server (`background/activity.js`)

* **`auditUrl`** (https): each action, approval and fast-replay step is also sent there as a JSON
  batch (up to 500 entries) with the extension version and the signed-in account. While the server
  is unreachable, entries wait in the browser (up to 5,000) and are retried every minute.
* Settings → Organization policy shows the rules in force and whether the endpoint is up to date.

## Verification

* New suite `scripts/e2e-policy.mjs`: writes a real Chrome policy file, so Chrome itself delivers
  the policy — **11 checks passed**: delivery, features off and locked, saving cannot unlock them,
  a blocked site, entries kept while the endpoint is down and sent once it is back, the policy
  card, the locked settings, voice off in Settings and in the side panel. It runs in CI.
* Agent end-to-end suite: **145 checks passed** (144 in 2.7), including helper agents removed from
  the model's tools when turned off.
* Extension e2e suite, unit, bridge, desktop-link and relay tests: all passed.

## Also fixed

* GitHub's runners moved to Ubuntu 26.04, where Playwright 1.56 cannot install Chromium: CI, the
  nightly benchmark and store publishing now run on Ubuntu 24.04.
