# Task 3 — People Stable Location IDs

## Status

Implemented and committed on `feat/locations`.

Commit: `f6d29b4 feat(people): migrate location IDs`

## Changes

- Replaced `Person.location` with `Person.locationId`; `PeopleQuery.locations` remains `string[]` and now carries location IDs.
- Migrated seeded People records to the corresponding catalog IDs: Cairo to `loc-cairo`, Alexandria to `loc-alexandria`.
- Updated People filtering to compare location IDs.
- Changed the Person form location field to a catalog-backed select, saving IDs and retaining the selected ID during edits. The form shows localized empty-catalog guidance in English and Arabic and no longer accepts free-text locations.
- Updated the People directory filters to use catalog IDs and display current catalog names. Person details also resolve names from the catalog without persisting duplicated names.
- Added tests for seeded city mappings, ID filtering, form catalog selection and saving, and directory/details location labels.

## TDD Evidence

### RED

Command:

```powershell
Set-Location 'D:\Asset-Management\asset-management'
.\node_modules\.bin\ng.cmd test --watch=false --include 'src/app/features/people/**/*.spec.ts'
```

Result: exited 1 during Angular compilation, before tests ran. The 11 TypeScript diagnostics were tied to the old free-text shape—for example, `locationId` was not a property of `Person` and the form still required `location`. This confirmed the tests exposed the missing migration.

### GREEN

After implementation, the focused People suite passed: **5 test files, 34 tests**.

Command:

```powershell
Set-Location 'D:\Asset-Management\asset-management'
.\node_modules\.bin\ng.cmd test --watch=false --include 'src/app/features/people/**/*.spec.ts'
```

The required full suite then passed before commit: **16 test files, 59 tests**.

Command:

```powershell
Set-Location 'D:\Asset-Management\asset-management'
.\node_modules\.bin\ng.cmd test --watch=false
```

## Scope and Notes

Only the 16 files listed in the Task 3 brief were included in the commit. Existing unrelated changes were left untouched and uncommitted.

If a person's `locationId` is absent from the current catalog, list and details display the ID as a fallback; the task did not specify a deleted-location display policy.
