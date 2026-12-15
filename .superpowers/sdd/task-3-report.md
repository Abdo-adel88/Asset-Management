# Task 3 Report

## Status
Completed.

## Changes
- Added `ActivatedRoute` query parameter handling for `status`, `category`, `location`, and `department`.
- Added comma-separated and repeated status parameter support for supported asset statuses.
- Added `add=true` handling to open the create asset dialog.
- Added `Router` navigation clearing in `clearFilters()`.
- Removed the constructor's direct initial `loadAssets()` call so the route subscription is the single initial loader.
- Prevented duplicate loading when clearing already-empty query parameters.

## Commit
49321cc feat(assets): integrate route query state

## Test Summary
- `ng build` passed.
- The Angular build completed with only the existing initial-bundle size warning.
- `ng serve --host 127.0.0.1 --port 4200` started successfully.
- HTTP route checks returned `200` for:
  - `/assets?status=assigned`
  - `/assets?status=lost,retired`
  - `/assets?add=true`

## Concerns
- `pnpm build` could not run because the installed Corepack command points to a missing `corepack/dist/pnpm.js`; the build was verified with the installed `ng` CLI instead.
