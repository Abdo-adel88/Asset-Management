# Asset Management MVP Design

## Goal

Build the WhiteMatter Asset Management frontend MVP with an Angular 22 and PrimeNG inventory workflow using mock data.

## Scope

Implement:

- Standalone Angular application and lazy-loaded assets feature
- Asset inventory summary cards, search, filters, sorting, pagination
- Asset details
- Create and edit asset reactive forms
- Basic status management and permission-aware UI visibility
- Loading, empty, error, and success feedback
- Arabic RTL and English LTR support

Exclude from MVP: import, export, assignment, maintenance, transfer, retirement, activity history, and advanced reports.

## Architecture

- Feature-based structure under `src/app/features/assets`
- `AssetDataSource` interface for mock data access
- Mock implementation using RxJS and an in-memory array
- Standalone components and lazy routes
- PrimeNG Aura theme
- Mock current-user role: `IT Admin` in the first implementation
- HttpClient remains unused until a backend contract exists

## Search and Filter Logic

- Search is trimmed and case-insensitive across name, tag, serial number, and employee
- Search resets pagination to the first page and preserves active filters
- Categories combine with AND logic
- Multiple values within a category combine with OR logic
- Clear All clears filters and search
- Summary counts always use the full dataset
- Total card clears status filtering

## Forms

- Reactive form with required fields
- Duplicate asset-tag validation in the mock data source
- Preserve form values after validation or save errors
- Mark dirty/touched fields false only after successful save

## Verification

- Angular build succeeds
- Route loads
- Search/filter/sort/pagination work
- Create and edit preserve and validate state
- Loading, empty, and error states work
- RTL and LTR layouts remain usable
