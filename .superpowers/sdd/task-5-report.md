# Task 5: Locations Directory and Navigation

## Status

Implemented and verified the Locations directory, route, shell navigation, translations, and tests.

## RED Evidence

The focused Locations test run initially failed because the page component did not exist:

- `ng test --watch=false --include src/app/features/locations/pages/locations-list/locations-list.spec.ts`
- Failed with `Could not resolve "./locations-list"` / `TS2307`.

## GREEN Evidence

- Focused Locations tests: 1 test file passed, 10 tests passed.
- Full suite: 17 test files passed, 76 tests passed.
- Browser verification:
  - `/locations` loaded and displayed seeded location names and counts.
  - Seeded counts matched the directory: Cairo 5 assets/3 People, Alexandria 3/2, New Cairo 2/0.
  - Create and edit dialogs updated the mock directory.
  - Cairo deletion showed a localized protected-delete explanation.
  - An unused Giza location was created and successfully deleted.
  - Switching to Arabic set RTL and localized the Locations page/table.

## Build Evidence

- `ng build` exited successfully.
- Existing initial-bundle warning remains: initial bundle 843.67 kB exceeded the 600 kB budget by 243.67 kB.
- No bundle optimization was added.

## Acceptance

- Lazy `/locations` route and shell breadcrumb/navigation: complete.
- Search and seeded asset/People counts: complete.
- Create/edit with trimmed required names and duplicate/save error retention: complete.
- Delete confirmation, in-use feedback, and successful reload: complete.
- Loading, retryable load error, empty catalog, and no-results states: complete.
- English/Arabic translations and RTL/LTR behavior: complete.
- Existing stable-ID behavior for Assets and People remained green.

## Concern

No backend blocker. The mock delete source emits `EMPTY`; the page handles both `next` and `complete` so successful deletion closes the dialog and reloads consistently.

## Review Fixes

- Added a dedicated `.table-scroll-wrapper` around the locations table, with horizontal overflow and a 640px minimum table host width. The minimum width ensures the new wrapper—not the document—can scroll on narrow screens while the panel retains its border.
- Added a focused table-within-wrapper assertion, a no-search-results state assertion separate from the empty-catalog test, and DOM assertions that generic save and delete errors remain visible.
- Left delete error classification unchanged: `LocationsService` exposes native `Error` messages and the protected “in use” case is the only delete failure with distinct user-facing feedback. Other delete failures intentionally share the generic translated error; adding typed error infrastructure is outside this review fix.

## Review Fix Verification

- TDD RED: the focused list spec failed as expected before the wrapper implementation (`table-scroll-wrapper table` was `null`; 1 failed, 10 passed).
- Focused GREEN: `ng test --watch=false --include src/app/features/locations/pages/locations-list/locations-list.spec.ts` passed (1 file, 14 tests).
- Full suite: `ng test --watch=false` passed (17 files, 80 tests).
- Browser check at 375px wide in Arabic: table width 640px, wrapper width 326px with scroll width 640px, document width remained 375px, and both panel borders remained present. The wrapper adds no direction override.
- RTL fix: reproduced `html[dir=rtl]` with computed `body` and wrapper direction `ltr`. The global stylesheet's `body[dir=rtl]` selector did not match because `LocaleService` sets `dir` on `<html>`. Changed the selector to `html[dir="rtl"] body`.
- RTL verification: browser now reports computed direction `rtl` for body, app root, and table wrapper. At 375px viewport the wrapper scrolls 640px table content within a 326px viewport; document width remains 375px and the panel retains its border.
