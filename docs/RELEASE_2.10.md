# Infera Agent Web 2.10 — technical report

Infera Engine Ltd, London · 30 December 2026 · extension version 2.10.0

Phase D, enterprise trust, step 6: sites where the agent reads but never changes anything.

## Read-only sites (`background/read-only.js`)

* **Allowed there:** reading the page (text, structure, screenshots), scrolling, navigation keys
  (arrows, Page Up/Down, Home/End, Tab, Escape), hovering, following links and clicking controls
  that only show things (menus, tabs, dropdowns).
* **Refused there:** typing, form fields, file uploads, scripts, code edits, drag and drop, Enter,
  and clicks on controls that save, send, delete, approve, check or toggle (by role and type, and by
  name in English and Arabic). The agent is told the site is read-only and to tell the person what
  it found, not to look for another way.
* One rule for every path: the agent's actions (through the permission check every action passes),
  its helper agents and tasks sent from the account, and fast replay, which stops there without the
  agent taking over. Subdomains are included.
* Set by the organization (`readOnlySites` policy, see `docs/ENTERPRISE.md`) or by the person
  (Settings → Read-only sites, where the organization's sites are shown and cannot be removed).

## Fix

* The `type` action with a target clicked the target to focus it before the permission check. On a
  read-only site that click is now refused before it happens (tested with "Submit order" as target).

## Verification

* Extension e2e suite: 14 new checks on a real page: six reading actions work, eight changing
  actions are refused for the read-only reason, and the page is unchanged afterwards.
* Agent end-to-end suite: **149 checks passed** (148 in 2.9), including a fast replay on a read-only
  site that types nothing and stops without the agent.
* Organization policy suite: **13 checks passed** (11 in 2.9): read-only sites from the policy,
  subdomains, links allowed, other sites unaffected, and the Settings section.
* Unit, chain, bridge, desktop-link and relay tests: all passed.
