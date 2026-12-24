# StudyScope

Turn assignment estimates into a realistic daily study plan. StudyScope helps students see what fits before deadlines and which commitments need rethinking.

## Use it

Set a start date and daily focus time, then add tasks with deadlines and estimated minutes. Earlier deadlines get capacity first. Work can split across days, including the due date. Overdue or excess work remains visibly unscheduled. Try the built-in sample and move the focus-time slider to explore tradeoffs. Export allocated sessions as CSV. The export contains scheduled date, task title and allocated minutes only. It omits deadlines, original estimates and unscheduled work, and cannot restore a workspace; keep a separate record before clearing or replacing tasks. The export is unavailable when no sessions fit.

No account, backend, API key or paid service is needed. Tasks stay in browser localStorage. Google Fonts is used for typography; system-font fallbacks work when offline. The app makes no AI service calls and includes no analytics. Clearing browser storage removes saved work. CSV exports contain task names and should be shared only intentionally.

## Run locally

Use a static web server so ES modules load correctly:

```sh
python3 -m http.server 8000
```

Open http://localhost:8000. Do not just double-click index.html; browsers can block module imports on file URLs.

## Test

Node.js 18+ is sufficient. There are no npm dependencies:

```sh
node --test planner.test.mjs workspace.test.mjs
```

Tests cover deadline ordering, split allocations, overdue tasks, overflow, invalid input, date-only arithmetic, CSV quoting/formula handling, partially scheduled and fully overdue export boundaries and work/capacity conservation across varied workloads.

## Design

- `planner.mjs`: pure earliest-deadline-first allocator and CSV export.
- `app.mjs`: validated form inputs, safe text rendering and interactive schedule.
- `workspace.mjs`: task recovery independent of plan settings, validation before storage writes and saved-snapshot preservation.
- `styles.css`: responsive layout with keyboard focus states.
- `index.html`: semantic controls and live plan status.

Date arithmetic uses UTC date-only values, avoiding daylight-saving jumps. Scheduling is deterministic. User task names render with textContent, not HTML. CSV export prefixes spreadsheet formula-like titles.

## Limits

Every day has the same capacity; there are no class times, appointments, breaks or weekend exclusions. Deadlines are inclusive dates, not exact times. Estimates are supplied by the user. This is a workload planning aid, not a guarantee that tasks can be completed. Supports up to 40 tasks and deadlines within one year. A future version could support different capacity by weekday and actual-versus-estimated tracking.

## Build and AI disclosure

Created during Syntax Hacks 2026 in December 2026. OpenAI ChatGPT/Codex generated the initial implementation, UI design, documentation and tests and performed verification on Sophia's behalf. No existing hackathon project or third-party template was reused. The planning algorithm is deterministic JavaScript; it does not use a predictive model. External resource: Google Fonts (DM Sans and Manrope), with system fallbacks. AI assistance should be disclosed in any hackathon submission.


## Isolated workspace recovery fix

This branch is based on `fix/scheduled-session-export`. It has not been merged into the submitted app or its deployment. Clearing the plan start date or moving it more than a year before a task deadline previously saved invalid settings; reloading hid the saved tasks, and correcting the date could replace them with an empty list.

Settings and task changes now validate before replacing the saved workspace. Invalid settings leave tasks visible, clear the stale schedule and disable CSV export with a specific correction message. Reload restores the last valid snapshot. For a workspace already saved with invalid settings by the old version, valid tasks are recovered separately and remain available while the user corrects the settings; overdue tasks stay flagged. Unreadable task data remains untouched until explicit clear/sample replacement. Storage failures report that changes remain in the current tab and that reloading restores the previously saved workspace. This does not recover task data that was already overwritten or cleared.

All 18 Node tests pass (the prior ten plus eight recovery/storage regressions). New cases cover blank and too-early dates, unchanged snapshots on rejected saves, legacy invalid settings, overdue-task retention, invalid capacity, malformed saved data, storage failure and ordinary replacement operations.

On December 24, 2026, the assistant reproduced both failures in a private browser preview using synthetic data and an isolated storage key. Loading the exact legacy too-early snapshot with the fix recovered its 140-minute task; correcting the start to January 13, 2027 and reloading retained it as overdue. Browser checks also verified rejected blank/too-early edits, last-valid-date restoration after reload, ordinary add/save/delete, clear cancellation and confirmation, and sample replacement cancellation and confirmation. Legacy blank-date recovery and storage failure were covered by Node tests, not a separate browser fixture. Authentic screenshots were captured during browser verification. OpenAI ChatGPT/Codex implemented and tested this fix on Sophia Xu's behalf; this does not imply Sophia personally wrote or tested it.
