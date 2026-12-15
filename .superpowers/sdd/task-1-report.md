# Task 1 Report

## Implemented

- Added `asset-management/src/app/features/dashboard/models/dashboard.model.ts` with dashboard view, overview, attention, utilization, distribution, and distribution-item types.
- Added `asset-management/src/app/features/dashboard/services/dashboard.service.spec.ts` with the specified calculation test.
- Added `asset-management/src/app/features/dashboard/services/dashboard.service.ts` implementing dashboard data retrieval and derived calculations.

## TDD Evidence

- Failing run: `ng test --watch=false --include="src/app/features/dashboard/services/dashboard.service.spec.ts"`
- Initial failure: application bundle failed because `./dashboard.service` did not exist.
- Passing run: `ng test --watch=false --include="src/app/features/dashboard/services/dashboard.service.spec.ts"`
- Exact passing result:

```text
> Building...
√ Building...
Application bundle generation complete.

 RUN v5.1.2 D:/Asset-Management/.worktrees/dashboard/asset-management

 Test Files  1 passed (1)
 Tests       1 passed (1)
 Duration    3.53s (environment 73%, setup 24%, tests 2%, transform 1%, worker 1%)
```

Note: the `pnpm` wrapper was unavailable because Corepack could not resolve `C:\Program Files\nodejs\node_modules\corepack\dist\pnpm.js`; the same targeted test was run with the installed global `ng` CLI.

## Verification

- The targeted dashboard service test passes.
- Implementation is limited to Task 1 files.
- Current branch: `feat/dashboard`.

## Task 1 Fix

- Moved warranty-expiry evaluation ahead of the available/unassigned branch in `asset-management/src/app/features/dashboard/services/dashboard.service.ts`.
- Preserved attention priority: lost, maintenance, damaged, warranty, unassigned.
- Updated the Dashboard service fixture to use an available, unassigned asset with warranty expiry `2027-01-15`, within 90 days of the `2026-12-15` reference date.
- Added assertions that the fixture receives `warranty` attention and does not receive `unassigned` attention.

## Fix Verification

- Focused test command:

```text
.\node_modules\.bin\ng.cmd test --watch=false --include="src/app/features/dashboard/services/dashboard.service.spec.ts"
```

- Test evidence:

```text
> Building...
√ Building...
Application bundle generation complete. [3.350 seconds] - 2026-12-15T12:28:03.202Z

 RUN  v5.1.2 D:/Asset-Management/.worktrees/dashboard/asset-management

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  14:28:03
   Duration  3.99s (environment 75%, setup 20%, transform 2%, tests 1%)
```

## Remaining Task 1 Test Gap

- Updated `dashboard.service.spec.ts` with separate assets for lost, maintenance, damaged, warranty, and available/unassigned attention reasons.
- Asserted the exact ordered attention reasons: `['lost', 'maintenance', 'damaged', 'warranty', 'unassigned']`.
- Preserved the overview, utilization, and location-distribution assertions with values matching the five-asset fixture.

## Verification Evidence

- Ran from `asset-management` with the local Angular CLI:

```text
.\node_modules\.bin\ng.cmd test --watch=false --include="src/app/features/dashboard/services/dashboard.service.spec.ts"
```

- Result: `Test Files 1 passed (1)` and `Tests 1 passed (1)`.

## Combined Precedence Test

- Added a distinct `available` fixture with no `assignedTo` and warranty expiry `2027-01-15`, within 90 days of the `2026-12-15` reference date.
- Kept a separate available/unassigned fixture to preserve the `unassigned` reason; moved the other warranty fixture outside the 90-day window.
- Asserted the exact ordered reasons remain `['lost', 'maintenance', 'damaged', 'warranty', 'unassigned']`, and the combined fixture appears once with reason `warranty`.
- Preserved overview, utilization, and location-distribution assertions, updating overview/utilization values for the added fixture.
- Ran from `asset-management`:

```text
.\node_modules\.bin\ng.cmd test --watch=false --include="src/app/features/dashboard/services/dashboard.service.spec.ts"
```

- Result: `Test Files 1 passed (1)` and `Tests 1 passed (1)`.
