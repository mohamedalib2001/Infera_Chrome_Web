# Infera Agent Web 2.11 — technical report

Infera Engine Ltd, London · 30 December 2026 · extension version 2.11.0

The agent no longer waits to be asked: it starts when something happens. And it reads a whole
multi-page list in one step.

## Watchers (`background/watchers.js`, `lib/watch-match.js`)

* A watcher checks a page, or one part of it (CSS selector), every 5 minutes to 24 hours, in a
  minimized window of the person's own browser (so it sees what they see when signed in), with
  **no model and no cost** per check. Pages that render with JavaScript are waited for.
* Conditions: any change; a text appears; a text disappears; the first number goes below or above a
  value. Numbers are read in Latin and Arabic-Indic digits, with either thousands/decimal style
  (`1,299.00`, `1.299,50`, `٣٤٩٫٩٩`, `١٬٢٣٤`).
* It fires when the condition **starts** to hold, not on every check while it holds; "any change"
  first saves a baseline. "Only once" pauses the watcher after it fires.
* Actions: a notification (click opens the page); run a task with the agent, which is told what the
  part said before and now (marked as page data, not instructions); or run a saved workflow (fast
  replay when it is recorded).
* The agent sets one up from the chat (`watch_page`): it reads the part at once and reports what it
  says now and whether the condition already holds; a selector that is not on the page is refused
  and nothing is saved. Blocked sites cannot be watched.
* Studio → Watchers lists them with condition, action, last check and last firing, with Check now,
  Pause/Resume, Edit and Delete. Up to 20 watchers. Each firing goes to the activity log. Organizations
  can turn the feature off (`disabledFeatures: ["watchers"]`).

## Multi-page collection (`collect_pages`)

* One tool call reads every item of a list on each page (fields by CSS selector, `@attribute` for
  links, images and data attributes, returned as full addresses), then follows the next link, presses
  the next button (lists that change in place too), or uses a page-numbered address.
* Stops at the last page (no next control, or a disabled one), at a page with no new items, at
  `max_pages` (up to 50) or 5,000 rows, and says why. Duplicates are dropped; columns empty in every
  row are flagged as a probable wrong selector.
* Saves the whole table as xlsx, csv or json. The model sees only the summary and a preview, so a
  50-page list costs one step instead of fifty.

## Benchmark

* `bench/tasks.json`: 42 real-site tasks (from 20), 8 of them in Arabic, including multi-page
  collection, watchers, number inputs, key presses, hovering, drag and drop and a confirm dialog.
* The nightly workflow now checks, for free and without an account, that each task's ground-truth
  source can still be read (`bench.mjs --dry`, which fails when one cannot).

## Verification

* Agent end-to-end suite: **159 checks passed** (149 in 2.10). New: a number watcher on a page
  rendered by JavaScript fires once when the price falls and not again while it stays low; a "change"
  watcher keeps a baseline and fires on a change; a missing part is reported; a blocked site is
  refused; a task watcher runs the agent with the before/now text and "only once" pauses it; the
  `watch_page` tool reads the part at once and refuses a wrong selector without saving; firings are
  in the activity log; the Watchers tab; `collect_pages` across 3 linked pages (15 rows, Arabic text,
  full links, attributes, file saved), a list that changes in place (16 rows over 4 pages), a
  page-numbered address from page 2, a wrong column flagged, and an unmatched list.
* Unit tests: 23 watcher-condition checks (number formats, edges).
* Organization policy suite: **14 checks passed** (13 in 2.10): watchers turned off by the
  organization do not check pages.
* Extension e2e suite: all passed.
