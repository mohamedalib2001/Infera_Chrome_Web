# Infera Agent Web for organizations — admin guide

Infera Engine Ltd, London · extension ID `nablmcconmoblabfpbcfaplmbijmgdjc`

An IT administrator sets these rules once, for every managed browser, through Chrome's own
policy for extensions (Google Admin console, Windows Group Policy / registry, macOS
configuration profile, or a Linux policy file). Chrome delivers them to the extension; people
cannot change them. They apply together with the team rules set in the Infera Agent account.

## Settings

| Key | Type | Effect |
| --- | --- | --- |
| `enabled` | boolean | `false` turns the browser agent off. |
| `allowlist` | list of domains | The agent works only on these sites (empty = all). |
| `blocklist` | list of domains | The agent never opens these sites. |
| `readOnlySites` | list of domains | The agent may open, read and move around in these sites (subdomains included), but not type, fill in forms, upload, run scripts, drag, or press controls that save, send, delete or otherwise change data. Fast replays stop there too. People can add their own read-only sites in Settings; yours are shown there and cannot be removed. |
| `defaultPermissionMode` | `ask`, `auto`, `follow_a_plan` | The approval mode new tasks start in. |
| `disableSkipAllApprovals` | boolean | Removes the "skip all approvals" mode. |
| `disabledFeatures` | list | Turns features off for everyone: `voice`, `remoteTasks` (tasks sent from the account to this browser), `helpers` (parallel helper agents), `devtools`, `memory`, `webResearch`, `allTabs` (whole-browser access), `workflowImport`, `watchers` (pages checked in the background that start tasks). Unknown names are ignored and shown as such in Settings, so a typo does not cancel the rest. |
| `requireReviewer` | boolean | Every multi-step task is checked by the independent reviewer before it counts as done. |
| `auditUrl` | `https://` URL | Each action, approval and fast-replay step is also sent to this endpoint (see below). |
| `relayUrl` | `wss://` URL | The cloud bridge relay to use. |

Settings that the policy decides are locked in the extension's settings page and marked "Set by
your organization". The page also shows an "Organization policy" card with the rules in force and
whether the audit endpoint is up to date.

## Example

Google Admin console → Devices → Chrome → Apps & extensions → Users & browsers → select the
extension → Policy for extensions:

```json
{
  "blocklist": { "Value": ["bank.example.com"] },
  "readOnlySites": { "Value": ["crm.example.com", "erp.example.com"] },
  "disabledFeatures": { "Value": ["voice", "remoteTasks"] },
  "requireReviewer": { "Value": true },
  "auditUrl": { "Value": "https://siem.example.com/infera-agent" }
}
```

On Linux, the same rules as a file in `/etc/opt/chrome/policies/managed/infera.json`:

```json
{ "3rdparty": { "extensions": { "nablmcconmoblabfpbcfaplmbijmgdjc": {
  "blocklist": ["bank.example.com"],
  "readOnlySites": ["crm.example.com", "erp.example.com"],
  "disabledFeatures": ["voice", "remoteTasks"],
  "requireReviewer": true,
  "auditUrl": "https://siem.example.com/infera-agent"
} } } }
```

## The audit endpoint

The extension sends `POST` requests with `Content-Type: application/json`, in batches of up to 500
entries, and expects any `2xx` answer:

```json
{
  "source": "infera-agent-web",
  "version": "2.10.0",
  "extensionId": "nablmcconmoblabfpbcfaplmbijmgdjc",
  "user": "the Infera Agent account email, when signed in",
  "rows": [
    { "time": "2026-12-30T10:15:02.120Z", "at": 1798625702120, "task": "Download the invoices",
      "kind": "tool", "action": "navigate", "site": "portal.example.com", "result": "ok", "detail": "",
      "seq": 1287, "prev": "9f2c…", "hash": "41ab…" }
  ]
}
```

`kind` is `tool` (an action of the agent), `approval` (an approval request and its answer) or
`replay` (a step of a fast replay). While the endpoint is unreachable, entries wait in the browser
(up to 5,000) and are retried every minute. Only entries made after the policy is set are sent.
The endpoint must be `https://`. Your organization is the controller of the data it receives.

## Tamper evidence

Every entry is sealed when it is recorded: `hash` is the SHA-256 of the entry's fields
(`seq`, `at`, `task`, `kind`, `action`, `site`, `result`, `detail`) and of the previous entry's
`hash` (`prev`), as computed in `extension/lib/chain.js`. An entry edited, removed or reordered
afterwards breaks the chain:

* **In the browser:** Settings → Activity log → **Verify** says whether the log is intact, or which
  entry was changed or where entries are missing.
* **In an export:** `node scripts/verify-activity.mjs infera-activity-2026-12-30.csv` checks a CSV
  exported from Settings (exit code 0 = intact, 1 = changed).
* **On your audit server:** each batch carries `seq`, `prev` and `hash`, so the server can check that
  `prev` equals the previous entry's `hash` and that `seq` has no gaps between batches.

The oldest entries leave the browser's copy after 5,000 (and when the person clears it); the chain
goes on from the last entry, so the sequence numbers continue and the next entries still verify.
