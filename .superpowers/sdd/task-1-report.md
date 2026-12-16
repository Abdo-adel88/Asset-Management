# Task 1 Report: Location Catalog and Mock CRUD

## Implemented

- Added the `Location` model.
- Added the `LocationDataSource` contract and `LOCATION_DATA_SOURCE` injection token.
- Added `MockLocationDataSource` with seeded Cairo, Alexandria, and New Cairo records.
- Implemented cloned reads, create/update/delete, incrementing IDs, normalized duplicate checks, and missing-ID errors.
- Added `LocationsService` with trimmed names, required-name validation, uniqueness checks, and CRUD delegation.
- Provided `MockLocationDataSource` through `LOCATION_DATA_SOURCE` in `app.config.ts`.

## TDD Evidence

### RED: Mock source

Command:

`ng.cmd test --watch=false --include src/app/features/locations/services/mock-location-data-source.spec.ts`

Expected RED result: exit 1. The source test failed because `mock-location-data-source.ts` did not exist, producing `Could not resolve "./mock-location-data-source"` and TS2307.

### GREEN: Mock source

Command:

`ng.cmd test --watch=false --include src/app/features/locations/services/mock-location-data-source.spec.ts`

Result: exit 0; 1 test file passed and 5 tests passed.

### RED: Locations service

Command:

`ng.cmd test --watch=false --include src/app/features/locations/services/locations.service.spec.ts`

Expected RED result: exit 1. The service test failed because `locations.service.ts` did not exist, producing `Could not resolve "./locations.service"` and TS2307.

### GREEN: Focused source and service

Command:

`ng.cmd test --watch=false --include src/app/features/locations/services/mock-location-data-source.spec.ts --include src/app/features/locations/services/locations.service.spec.ts`

Result: exit 0; 2 test files passed and 8 tests passed.

## Complete Suite

Command:

`ng.cmd test --watch=false`

Result: exit 0; 13 test files passed and 48 tests passed.

## Files Changed for Task 1

- `asset-management/src/app/features/locations/models/location.model.ts`
- `asset-management/src/app/features/locations/services/location-data-source.ts`
- `asset-management/src/app/features/locations/services/mock-location-data-source.ts`
- `asset-management/src/app/features/locations/services/mock-location-data-source.spec.ts`
- `asset-management/src/app/features/locations/services/locations.service.ts`
- `asset-management/src/app/features/locations/services/locations.service.spec.ts`
- `asset-management/src/app/app.config.ts`

Existing People table changes and unrelated untracked files were not staged or committed.

## Review Finding Fix: Empty Deletion Completion

- Updated `MockLocationDataSource.deleteLocation()` to return RxJS `EMPTY` after removing the record, so successful deletion completes without emitting.
- Updated the source spec to assert that successful deletion emits no `next` value and does complete; it still verifies the record is removed.

### TDD Evidence

**RED:** Ran `ng.cmd test --watch=false --include src/app/features/locations/services/mock-location-data-source.spec.ts`. The focused test failed because deletion emitted a value (`expected true to be false`); 1 test failed and 4 passed.

**GREEN:** Applied the `EMPTY` return and reran the same command. Result: exit 0; 1 test file passed and all 5 tests passed.
