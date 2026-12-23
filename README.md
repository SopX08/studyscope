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
node --test planner.test.mjs
```

Tests cover deadline ordering, split allocations, overdue tasks, overflow, invalid input, date-only arithmetic, CSV quoting/formula handling and work/capacity conservation across varied workloads.

## Design

- `planner.mjs`: pure earliest-deadline-first allocator and CSV export.
- `app.mjs`: validated form inputs, local storage, safe text rendering and interactive schedule.
- `styles.css`: responsive layout with keyboard focus states.
- `index.html`: semantic controls and live plan status.

Date arithmetic uses UTC date-only values, avoiding daylight-saving jumps. Scheduling is deterministic. User task names render with textContent, not HTML. CSV export prefixes spreadsheet formula-like titles.

## Limits

Every day has the same capacity; there are no class times, appointments, breaks or weekend exclusions. Deadlines are inclusive dates, not exact times. Estimates are supplied by the user. This is a workload planning aid, not a guarantee that tasks can be completed. Supports up to 40 tasks and deadlines within one year. A future version could support different capacity by weekday and actual-versus-estimated tracking.

## Build and AI disclosure

Created during Syntax Hacks 2026 in December 2026. OpenAI ChatGPT/Codex generated the initial implementation, UI design, documentation and tests and performed verification on Sophia's behalf. No existing hackathon project or third-party template was reused. The planning algorithm is deterministic JavaScript; it does not use a predictive model. External resource: Google Fonts (DM Sans and Manrope), with system fallbacks. AI assistance should be disclosed in any hackathon submission.


## Prepared export clarification

The [scheduled-session export branch](https://github.com/SopX08/studyscope/tree/fix/scheduled-session-export) makes the export scope explicit in the interface, corrects the clear/sample confirmation advice, uses a descriptive download filename and allows the longer export button to wrap.

All ten tests pass on that branch, including partially scheduled and fully overdue CSV cases. The assistant also checked an actual browser download, disabled export when all work was overdue, and cancellation of both confirmation prompts. Implementation and verification were performed with OpenAI ChatGPT/Codex on Sophia Xu's behalf.

The interface changes remain isolated from this branch and the submitted deployment. The CSV limitation documented above applies to the existing app as well: exported sessions cannot restore a workspace.
