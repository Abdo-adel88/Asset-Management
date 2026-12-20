# Task 2 Report: Record Asset and Person Changes

## Implemented

- Injected `ActivityLogService` into `MockAssetDataSource` and recorded asset create/update events only after validation and mock-state mutation.
- Injected `ActivityLogService` into `PeopleService` and recorded create events after successful source emissions. Person update events are recorded only after the people source emits the update result; when a name change requires assigned-asset synchronization, logging occurs only after synchronization and the person update both succeed.
- Update events list only actual changed field names. Identifiers and timestamps are excluded, and no field values are recorded.
- `updateAssignedPersonName` does not create an asset event.
- Added focused tests for successful asset/person creates and updates, duplicate tag/identity failures, missing-asset and synchronization failures, changed field names, and person-name synchronization producing exactly one person event.

## TDD Evidence

### RED

Command, run from `D:\Asset-Management\asset-management`:

```powershell
.\node_modules\.bin\ng.cmd test --watch=false --include=src/app/features/assets/services/mock-asset-data-source.spec.ts --include=src/app/features/people/services/people.service.spec.ts
```

Result: exit 1. Both focused spec files built and ran; 5 activity assertions failed (2 asset, 3 people) because successful writes had not yet recorded session events. The other 14 tests passed.

### GREEN

The same focused command was run after implementation and again after the final review adjustments.

Result: exit 0.

```text
Test Files  2 passed (2)
Tests       19 passed (19)
```

## Self-Review

- Reviewed the four-file diff and confirmed the event writes are limited to the requested successful create/update paths.
- Confirmed duplicate validation, missing-asset, and failed name-synchronization paths produce no events; the synchronization regression checks that only a `person` event is recorded.
- `git diff --check` passed.
- Only the four Task 2 source/spec files were staged and committed.
- The pre-existing modified `.superpowers/sdd/task-1-report.md` and untracked `docs/superpowers/plans/2026-12-16-locations-directory-layout.md` were not changed or staged.
- The full suite and production build were not run; the requested focused asset/people specs passed.

## Commit

- `6ab42c6` — `feat(activity): log asset and person changes`

## Task 2 Review Follow-up

### Findings Addressed

- Excluded `assetTag` from asset update `changedFields`.
- Excluded `employeeId` from person update `changedFields`.
- Retained legitimate changed fields (`name`, `criticality`, and `department`) and continued recording field names only, never field values.

### Focused Tests

- `asset-management/src/app/features/assets/services/mock-asset-data-source.spec.ts` now changes `assetTag` alongside regular fields and asserts that only the regular field names are recorded.
- `asset-management/src/app/features/people/services/people.service.spec.ts` now changes `employeeId` alongside regular fields and asserts that only the regular field names are recorded.

### Verification

Command, run from `D:\Asset-Management`:

```powershell
Set-Location D:\Asset-Management\asset-management; .\node_modules\.bin\ng.cmd test --watch=false --include=src/app/features/assets/services/mock-asset-data-source.spec.ts --include=src/app/features/people/services/people.service.spec.ts
```

Output:

```text
> Building...
√ Building...
Application bundle generation complete. [3.980 seconds] - 2026-12-20T14:27:27.621Z

 RUN  v5.1.2 D:/Asset-Management/asset-management


 Test Files  2 passed (2)
      Tests  19 passed (19)
   Start at  16:27:28
   Duration  10.66s (tests 53%, environment 33%, setup 12%, transform 2%)
```

### Commit

- `8938950` — `fix(activity): exclude asset and person identifiers`

### Self-Review

- Confirmed both identifier-change regressions failed before the service changes because their identifiers appeared in `changedFields`, then passed with the exclusions.
- Reviewed the focused diff: the only implementation changes add the asset/person identifiers to their existing excluded-field sets; expected non-identifier fields remain unchanged.
- `git diff --check` passed, and only the four requested code/spec files were included in the fix commit.
