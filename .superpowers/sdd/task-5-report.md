# Task 5: Build and Verify the Dashboard

## Changes

- Configured the app spec with `provideRouter` and a minimal Transloco provider/loader so the shell creates without Transloco DI errors.
- Replaced the obsolete starter-title expectation with assertions for the WhiteMatter shell brand and Assets breadcrumb.

## Verification

Working directory for Angular commands: `D:\Asset-Management\.worktrees\dashboard\asset-management`.

| Command | Outcome |
| --- | --- |
| `.\node_modules\.bin\ng.cmd test --watch=false --include='src/app/app.spec.ts'` | Passed: 1 test file, 2 tests. |
| `.\node_modules\.bin\ng.cmd test --watch=false --include='src/app/features/dashboard/services/dashboard.service.spec.ts'` | Passed: 1 test file, 1 test. |
| `.\node_modules\.bin\ng.cmd build` | Passed. Angular reported the initial bundle exceeded its 600 kB budget (832.43 kB); build exited successfully. |

Baseline reproduction before the spec change:
`.\node_modules\.bin\ng.cmd test --watch=false --include='src/app/app.spec.ts'` failed both tests with `NG0201: No provider found for InjectionToken TRANSLOCO_TRANSPILER`.

Server was launched with the local CLI:
`Start-Process -FilePath $env:ComSpec -ArgumentList '/c', 'node_modules\.bin\ng.cmd serve --host 127.0.0.1 --port 4201' -WorkingDirectory $project -PassThru`
where `$project` was `D:\Asset-Management\.worktrees\dashboard\asset-management`.

Both `http://127.0.0.1:4201/dashboard` and `http://127.0.0.1:4201/assets` returned HTTP 200. Browser verification confirmed the Dashboard route rendered its heading, overview cards and attention list; Assets rendered its heading and table with 10 results.

The server was stopped by PID with `Stop-Process -Id 56448` (wrapper PID `55676` was also stopped by PID). Port 4201 was confirmed clear afterward.

## Final whole-branch review fixes (2026-12-15)

- Replaced English attention context with the `dashboard.attentionLost`, `dashboard.attentionMaintenance`, `dashboard.attentionDamaged`, `dashboard.attentionWarranty`, and `dashboard.attentionUnassigned` translation contract, including warranty `days` parameters.
- Normalized the reference date and warranty expiry to local day starts, counted elapsed calendar days, and kept the warranty window at 90 calendar days.
- Added English and Arabic translations, Transloco rendering, and locale-aware percentage/count formatting to the dashboard.
- Added service coverage for same-day expiry (`days: 0`), the 90-day boundary (including the 91st-day exclusion), and exact context keys, plus component coverage for English/Arabic number formatting.

Verification from `D:\Asset-Management\.worktrees\dashboard\asset-management`:

| Command | Outcome |
| --- | --- |
| `.\node_modules\.bin\ng.cmd test --watch=false --include='src/app/features/dashboard/services/dashboard.service.spec.ts'` | Passed: 1 test file, 1 test. |
| `.\node_modules\.bin\ng.cmd test --watch=false --include='src/app/app.spec.ts'` | Passed: 1 test file, 2 tests. |
| `.\node_modules\.bin\ng.cmd test --watch=false --include='src/app/features/dashboard/pages/dashboard/dashboard.spec.ts'` | Passed: 1 test file, 1 test. |
| `.\node_modules\.bin\ng.cmd test --watch=false` | Passed: 4 test files, 5 tests. |
| `.\node_modules\.bin\ng.cmd build` | Passed. Existing initial bundle budget warning: 832.45 kB vs 600 kB; exit code 0. |

## Timezone portability follow-up (2026-12-15)

- Changed the dashboard service spec's reference date to local midnight with `new Date(2026, 11, 15, 0, 0, 0, 0)`.
- Confirmed `TZ=America/Los_Angeles` is supported by Node in this Windows shell (`Intl.DateTimeFormat().resolvedOptions().timeZone` reported `America/Los_Angeles`).

| Command | Outcome |
| --- | --- |
| Focused service test in current timezone (`Africa/Cairo`) | Passed: 1 test file, 1 test. |
| Focused service test with `TZ=America/Los_Angeles` | Passed: 1 test file, 1 test. |

Before the date change, the focused test under `America/Los_Angeles` produced an unhandled assertion error at the expected attention reasons, confirming the timezone-dependent failure.
