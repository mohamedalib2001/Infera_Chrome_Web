# Infera Agent Web 2.9 — technical report

Infera Engine Ltd, London · 30 December 2026 · extension version 2.9.0

Phase D, enterprise trust, step 5: the activity log can no longer be changed without it showing.

## Tamper-evident activity log (`lib/chain.js`, `background/activity.js`)

* Each entry is sealed when it is recorded with a sequence number and a SHA-256 fingerprint of
  its fields and of the entry before it. Editing, removing or reordering an entry afterwards breaks
  the chain at that entry.
* **Settings → Activity log → Verify** says "Intact: N entries (#a–#b)", or names the entry that
  was changed or where entries are missing.
* The **CSV export** carries `seq`, `prev` and `hash`; `scripts/verify-activity.mjs` verifies an
  exported file on any computer with Node.js (exit code 0 = intact, 1 = changed).
* Batches sent to the company's **audit server** (`auditUrl` policy) carry the same fingerprints, so
  the server can check continuity between batches. Format in `docs/ENTERPRISE.md`.
* The chain goes on after the oldest entries are trimmed or the log is cleared. Writes are
  serialized so two entries never share a sequence number. Entries recorded before 2.9 are shown
  as recorded before verification existed.

## Verification

* New unit test `scripts/test-chain.mjs` (in `npm test`): intact, edited, removed, reordered,
  trimmed, pre-2.9 entries, continuing after a clear, and the CSV verifier on a real file with
  quotes, commas, line breaks and Arabic.
* Agent end-to-end suite: **148 checks passed** (145 in 2.8). In the real browser it edits one
  stored entry and removes another (each reported at the right entry), verifies an exported CSV and
  an edited copy of it, and clicks Verify in Settings.
* Organization policy suite: **11 checks passed**, now also checking the fingerprints in the batches
  sent to the audit server. Extension e2e, unit, bridge, desktop-link and relay tests: all passed.
