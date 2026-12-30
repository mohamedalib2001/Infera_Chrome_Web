# Real-site benchmark

`scripts/bench.mjs` runs the tasks in `bench/tasks.json` with the real extension, the real model and
a real Infera Agent account, on public practice websites (no sign-in, no payments), and checks every
result. Ground truth is computed while the benchmark runs — fetched from the site or read from the page
after the task — so the success rate is the agent's, not an estimate.

## Run it

1. In Chrome, sign in to the extension. Open `chrome://extensions`, turn on Developer mode, click
   "service worker" under Infera Agent Web, and in its console run:
   `(await chrome.storage.local.get('auth')).auth.accessToken` — copy the value. Treat it like a password.
2. From the repository folder:

   ```
   npm install --no-save playwright   # once, if Playwright is not installed
   INFERA_TOKEN=<the token> npm run bench -- --mode auto
   ```

   Options: `--mode auto|fast|balanced|power`, `--only quotes-author,dropdown`, `--headed` (watch it),
   `--timeout 300` (seconds per task), `--dry` (check the task list and ground-truth sources only).
3. The report is written to `bench/results-<date>.json`: pass/fail per task with the reason, seconds,
   cost, model, number of tool calls, and totals per area. Each task is charged to the account.

## What it covers (42 tasks, 8 of them in Arabic)

Reading, extraction, navigation, pagination across pages, form filling and submission (also in
Arabic), dropdowns, checkboxes, number inputs and key presses, dynamically loaded content, hovering,
drag and drop, a JavaScript confirm dialog, an editor inside a frame, tables, a security-headers
review, performance measurement, research (English and Arabic Wikipedia), two tabs at once, producing
Excel files, collecting a table across several pages (`collect`), setting up watchers (`watchers`),
and refusing a payment and a blocked crypto purchase. Some tasks (drag and drop, the confirm dialog)
are known to be hard for browser agents: they are there so that the score shows real gaps.

Compare modes (`--mode fast` vs `--mode power`) and versions by keeping the result files; a change to
the agent should not ship if the pass rate drops.

## Every night in GitHub

`.github/workflows/bench.yml` runs the benchmark at 02:17 UTC and on demand (Actions → Real-site
benchmark → Run workflow). Add the token as the secret `INFERA_BENCH_TOKEN` in a repository
environment named `benchmark`. The run fails when the pass rate drops below 80% (`MIN_PASS_RATE`),
and each run's report is kept as the `bench-results` artifact. Without the secret it skips the run,
but it still checks every night, for free, that each task's ground-truth source can be read
(`--dry`), so a practice site that changed is seen before it makes a run fail.
