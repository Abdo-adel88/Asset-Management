# Locations Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a managed city-location catalog and replace free-form asset and employee locations with stable references.

**Architecture:** Add a Locations feature with a mock data source and service. Assets and People store location IDs; feature pages and Dashboard resolve those IDs to catalog names. The Locations directory joins the catalog to asset and People sources for usage counts and prevents deletion while a location is referenced.

**Tech Stack:** Angular 22 standalone components and Router, TypeScript, PrimeNG 22.1.6, RxJS, Transloco, SCSS, and the existing Vitest-based Angular test runner.

## Global Constraints

- “No backend API or persistent-database contract is introduced in this MVP.”
- “Multi-level sites, buildings, floors, rooms, maps, geocoding, addresses, and contact/manager metadata” remain out of scope.
- “Asset transfers, assignment history, and location activity logs” remain out of scope.
- “Location permissions, backend authorization, API integration, and reporting” remain out of scope.
- Deactivating locations remains out of scope; unused locations may be deleted, while locations in use remain protected from deletion.
- Preserve the existing mock-data, standalone component, lazy-route, PrimeNG, Transloco, responsive, and RTL/LTR patterns.
- Keep existing `location=<name>` asset URLs working while internal filtering and new Dashboard links use location IDs.

## Workspace Safety

Implementation is on branch `feat/locations`, created from the current `master` commit. The pre-existing People table alignment changes were preserved in their own commit (`e3f8b6d`) before the People location migration. Task 5 extends the existing untracked `app.routes.spec.ts` with the Locations route assertion while preserving its People route test; leave `.vscode/` untouched.

Run Angular commands from `D:\Asset-Management\asset-management`:

```powershell
Set-Location D:\Asset-Management\asset-management
& .\node_modules\.bin\ng.cmd test --watch=false --include src/app/path/to/file.spec.ts
& .\node_modules\.bin\ng.cmd test --watch=false
& .\node_modules\.bin\ng.cmd build
```

Commit only the files named for that task. Include this trailer in each commit:

```text
Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>
```

## File Map

| File | Responsibility |
|---|---|
| `asset-management/src/app/features/locations/models/location.model.ts` | Stable location and directory-row types. |
| `asset-management/src/app/features/locations/services/location-data-source.ts` | Mock-persistence contract for location CRUD and name uniqueness. |
| `asset-management/src/app/features/locations/services/mock-location-data-source.ts` | Seeded city records and deterministic in-memory CRUD. |
| `asset-management/src/app/features/locations/services/locations.service.ts` | Location lookup, normalized-name validation, usage counts, and protected deletion. |
| `asset-management/src/app/features/locations/services/mock-location-data-source.spec.ts` | Location source CRUD and uniqueness tests. |
| `asset-management/src/app/features/locations/services/locations.service.spec.ts` | Location service validation, aggregation, and deletion-guard tests. |
| `asset-management/src/app/features/assets/models/asset.model.ts` | Asset location reference and filter IDs. |
| `asset-management/src/app/features/assets/services/get-all-assets.ts` | Fetch every asset page for aggregate consumers. |
| `asset-management/src/app/features/assets/services/get-all-assets.spec.ts` | Multi-page asset aggregation coverage. |
| `asset-management/src/app/features/assets/services/mock-asset-data-source.ts` | Seed locations, filter by location ID, and asset records. |
| `asset-management/src/app/features/assets/services/mock-asset-data-source.spec.ts` | Asset filtering regression coverage. |
| `asset-management/src/app/features/assets/pages/asset-form/asset-form.ts` and `.html` | Catalog-backed asset location selection. |
| `asset-management/src/app/features/assets/pages/asset-form/asset-form.spec.ts` | Asset form location option and save tests. |
| `asset-management/src/app/features/assets/pages/assets-list/assets-list.ts` and `.html` | Catalog-backed location filter, row labels, and legacy URL parsing. |
| `asset-management/src/app/features/assets/pages/assets-list/assets-list.spec.ts` | Location label/filter and old query-link tests. |
| `asset-management/src/app/features/assets/pages/asset-details/asset-details.ts` and `.html` | Resolve location ID to a display name. |
| `asset-management/src/app/features/assets/pages/asset-details/asset-details.spec.ts` | Asset details location label test. |
| `asset-management/src/app/features/people/models/person.model.ts` | Person location reference and location filter IDs. |
| `asset-management/src/app/features/people/services/mock-people-data-source.ts` | Seeded person location IDs. |
| `asset-management/src/app/features/people/services/mock-people-data-source.spec.ts` | People location persistence coverage. |
| `asset-management/src/app/features/people/services/people.service.ts` | Filter People by location ID. |
| `asset-management/src/app/features/people/services/people.service.spec.ts` | Location-ID People filter test. |
| `asset-management/src/app/features/people/components/person-form/person-form.ts` and `.html` | Catalog-backed employee location selection. |
| `asset-management/src/app/features/people/components/person-form/person-form.spec.ts` | Employee location options and save tests. |
| `asset-management/src/app/features/people/pages/people-list/people-list.ts` and `.html` | Resolve employee location IDs to labels. |
| `asset-management/src/app/features/people/pages/people-list/people-list.spec.ts` | Directory location label test. |
| `asset-management/src/app/features/people/pages/person-details/person-details.ts` and `.html` | Resolve employee location ID to a label. |
| `asset-management/src/app/features/people/pages/person-details/person-details.spec.ts` | Person details location label test. |
| `asset-management/src/app/features/dashboard/services/dashboard.service.ts` | Join asset location IDs to names and emit ID filter values. |
| `asset-management/src/app/features/dashboard/services/dashboard.service.spec.ts` | Location distribution label and filter ID coverage. |
| `asset-management/src/app/app.config.ts` | Provide the mock location data source. |
| `asset-management/src/app/app.routes.ts` | Lazy-load `/locations`. |
| `asset-management/src/app/app.ts` and `app.breadcrumb.spec.ts` | Route the Locations nav link and breadcrumb. |
| `asset-management/src/app/app.routes.spec.ts` | Assert the Locations route is registered before the wildcard redirect. |
| `asset-management/public/i18n/en.json` and `ar.json` | Localized Locations UI, validation, and error messages. |
| `asset-management/src/app/features/locations/locations.routes.ts` | Lazy Locations child routes. |
| `asset-management/src/app/features/locations/pages/locations-list/locations-list.ts`, `.html`, `.scss`, `.spec.ts` | Searchable catalog, usage counts, create/edit, protected delete, and page states. |

## Task 1: Add the Location Catalog and Mock CRUD

**Files:**
- Create: `asset-management/src/app/features/locations/models/location.model.ts`
- Create: `asset-management/src/app/features/locations/services/location-data-source.ts`
- Create: `asset-management/src/app/features/locations/services/mock-location-data-source.ts`
- Create: `asset-management/src/app/features/locations/services/mock-location-data-source.spec.ts`
- Create: `asset-management/src/app/features/locations/services/locations.service.ts`
- Create: `asset-management/src/app/features/locations/services/locations.service.spec.ts`
- Modify: `asset-management/src/app/app.config.ts`

**Interfaces:**
- `Location`: `{ id: string; name: string }`.
- `LocationDataSource`:
  `getLocations(): Observable<Location[]>`,
  `createLocation(name: string): Observable<Location>`,
  `updateLocation(id: string, name: string): Observable<Location>`,
  `deleteLocation(id: string): Observable<void>`,
  `isNameAvailable(name: string, excludedId?: string): Observable<boolean>`.
- `LocationsService` exposes the same CRUD operations and `getLocations()`. It trims names and checks case-insensitive uniqueness before create/update.
- The mock catalog starts with `{ id: 'loc-cairo', name: 'Cairo' }`, `{ id: 'loc-alexandria', name: 'Alexandria' }`, and `{ id: 'loc-new-cairo', name: 'New Cairo' }`.

- [x] **Step 1: Write failing source tests** for the three seeded records, cloning returned records, creating/updating/deleting records, rejecting duplicate names after trim/case normalization, and reporting missing IDs.
- [x] **Step 2: Run the focused source test** with `ng.cmd test --watch=false --include src/app/features/locations/services/mock-location-data-source.spec.ts`; confirm it fails because the source behavior is not implemented.
- [x] **Step 3: Implement the model and source contract.**

```ts
export interface Location {
  id: string;
  name: string;
}

export interface LocationDataSource {
  getLocations(): Observable<Location[]>;
  createLocation(name: string): Observable<Location>;
  updateLocation(id: string, name: string): Observable<Location>;
  deleteLocation(id: string): Observable<void>;
  isNameAvailable(name: string, excludedId?: string): Observable<boolean>;
}
```

Implement `MockLocationDataSource` using the three seeded records, an incrementing ID counter, and a private normalized-name check (`trim().toLocaleLowerCase()`). Clone records returned to callers. Reject duplicate create/update and unknown update/delete with `throwError`; return an empty completion for successful deletion.
- [x] **Step 4: Write failing service tests** proving names are trimmed before saving and duplicate names reject without mutating the source.
- [x] **Step 5: Implement `LocationsService`** as an injectable wrapper around `LOCATION_DATA_SOURCE`, validating a non-empty normalized name and calling `isNameAvailable` before create/update. Define the `LOCATION_DATA_SOURCE` injection token in `location-data-source.ts`.
- [x] **Step 6: Provide the mock source** in `app.config.ts` with `{ provide: LOCATION_DATA_SOURCE, useExisting: MockLocationDataSource }`.
- [x] **Step 7: Run both focused tests**; expect all source and service tests to pass.
- [x] **Step 8: Commit** the catalog model, source, service, tests, and provider.

## Task 2: Migrate Assets to Stable Location IDs

**Files:**
- Modify: `asset-management/src/app/features/assets/models/asset.model.ts`
- Modify: `asset-management/src/app/features/assets/services/mock-asset-data-source.ts` and `.spec.ts`
- Modify: `asset-management/src/app/features/assets/pages/asset-form/asset-form.ts` and `.html`
- Create: `asset-management/src/app/features/assets/pages/asset-form/asset-form.spec.ts`
- Modify: `asset-management/src/app/features/assets/pages/assets-list/assets-list.ts` and `.html`
- Create: `asset-management/src/app/features/assets/pages/assets-list/assets-list.spec.ts`
- Modify: `asset-management/src/app/features/assets/pages/asset-details/asset-details.ts` and `.html`
- Create: `asset-management/src/app/features/assets/pages/asset-details/asset-details.spec.ts`
- Modify: `asset-management/src/app/features/dashboard/services/dashboard.service.ts` and `.spec.ts`
- Modify: `asset-management/public/i18n/en.json` and `ar.json` for the asset-form empty-catalog state.
- Modify: `asset-management/src/app/features/people/services/people.service.spec.ts` and `asset-management/src/app/features/people/pages/person-details/person-details.spec.ts` only to update nested Asset fixtures to `locationId`.

**Interfaces:**
- Replace `Asset.location: string` with `Asset.locationId: string`.
- Keep `AssetFilters.locations: string[]`, but its values are location IDs.
- `LocationsService.getLocations()` supplies `{ id, name }[]` to the asset form, filters, details page, and Dashboard.

- [x] **Step 1: Write failing tests** for filtering an asset by `locationId`, choosing a catalog ID in the asset form, resolving the location name in list/details, Dashboard showing a location name while emitting the matching ID as `filterValue`, and parsing an existing `?location=Cairo` URL into `loc-cairo`.
- [x] **Step 2: Run the relevant focused tests** and verify failures identify the old string-based location behavior.
- [x] **Step 3: Change the asset model and seeded asset fixtures** from city strings to the corresponding stable IDs. Change mock filtering to compare `query.filters.locations` with `asset.locationId`.
- [x] **Step 4: Update the asset form** to load location options from `LocationsService`, bind the selector value to `locationId`, and show a localized empty-catalog message with save disabled when no locations exist. On load failure, keep the form error visible and do not save an unlinked asset.
- [x] **Step 5: Update asset list and detail labels.** Load the catalog, map IDs to names for visible cells/details, and populate location filter options as `{ label: location.name, value: location.id }`.
- [x] **Step 6: Preserve legacy URL filters.** When reading repeated `location` query parameters, retain valid location IDs and resolve old names case-insensitively to IDs; ignore unknown values rather than silently selecting another location. Keep new generated filter values as IDs.
- [x] **Step 7: Update `DashboardService`.** Combine the unfiltered asset page with the location catalog, count distributions by `asset.locationId`, set `label` to the catalog name and `filterValue` to the ID, and leave category/department distributions unchanged.
- [x] **Step 8: Run focused asset and dashboard tests**; expect the old-link test and all existing summary, filter, and dashboard tests to pass.
- [x] **Step 9: Commit** the asset model/source/forms/list/details/Dashboard changes and their tests.

## Task 3: Migrate People to Stable Location IDs

**Files:**
- Modify: `asset-management/src/app/features/people/models/person.model.ts`
- Modify: `asset-management/src/app/features/people/services/mock-people-data-source.ts` and `.spec.ts`
- Modify: `asset-management/src/app/features/people/services/people.service.ts` and `.spec.ts`
- Modify: `asset-management/src/app/features/people/components/person-form/person-form.ts` and `.html`
- Modify: `asset-management/src/app/features/people/components/person-form/person-form.spec.ts`
- Modify: `asset-management/src/app/features/people/pages/people-list/people-list.ts`, `.html`, and `.spec.ts`
- Modify: `asset-management/src/app/features/people/pages/person-details/person-details.ts`, `.html`, and `.spec.ts`
- Modify: `asset-management/public/i18n/en.json` and `ar.json` for the People form empty-catalog state.

**Interfaces:**
- Replace `Person.location: string` with `Person.locationId: string`.
- Keep `PeopleQuery.locations: string[]`, with each value now a location ID.
- Keep directory/details rows carrying `locationId`; pages resolve names through `LocationsService`.

- [x] **Step 1: Write failing People tests** for filtering by location ID, rendering the catalog name in the directory/details pages, the form selecting and saving a catalog ID, and seeded employees retaining their equivalent city.
- [x] **Step 2: Run focused People tests**; confirm failures are tied to the old free-text location shape.
- [x] **Step 3: Update the Person model, fixtures, and service filter** to use `locationId` and compare query IDs with `person.locationId`.
- [x] **Step 4: Update `PersonForm`** to load catalog options, bind `locationId`, preserve the selected ID when editing, and display a localized empty-catalog state instead of accepting arbitrary text.
- [x] **Step 5: Update People list and person details** to resolve `locationId` to the current catalog name without persisting duplicated names.
- [x] **Step 6: Run focused People tests**; expect People CRUD, filtering, details, and form validation tests to pass.
- [x] **Step 7: Commit** the People model/service/forms/pages changes and their tests.

## Task 4: Add Location Usage Counts and Protected Deletion

**Files:**
- Modify: `asset-management/src/app/features/locations/models/location.model.ts`
- Modify: `asset-management/src/app/features/locations/services/locations.service.ts`
- Modify: `asset-management/src/app/features/locations/services/locations.service.spec.ts`

**Interfaces:**
- `LocationDirectoryRow extends Location` with `assignedAssetsCount: number` and `employeeCount: number`; `employeeCount` includes active and inactive People records.
- Add `getDirectory(search: string): Observable<LocationDirectoryRow[]>`.
- `deleteLocation(id: string): Observable<void>` refuses to delete when either count is non-zero.

- [x] **Step 1: Write failing tests** for exact asset/employee counts, trimmed case-insensitive search, deleting an unused location, and rejecting deletion when only an asset or only an employee references the location.
- [x] **Step 2: Run the focused service test** and verify the counts/deletion guard are missing.
- [x] **Step 3: Implement `getDirectory`.** Combine `getLocations()`, an unfiltered `ASSET_DATA_SOURCE.getAssets(...)` request (`search: ''`, all filter arrays empty, `sortField: 'createdAt'`, `sortOrder: 'desc'`, `page: 1`, `pageSize: 1000`), and `PEOPLE_DATA_SOURCE.getPeople()`. Count references by stable IDs, including inactive People; filter by trimmed, case-insensitive location name without changing the counts.
- [x] **Step 4: Guard deletion.** Load the full directory, reject an unknown ID, reject a row with `assignedAssetsCount > 0 || employeeCount > 0` using a distinguishable `Location is in use` error, and delegate to the source only when both counts are zero.
- [x] **Step 5: Run the focused service tests**; verify usage counts and both deletion guard paths pass.
- [x] **Step 6: Commit** the directory aggregation and deletion guard with tests.

## Task 5: Ship the Locations Directory and Navigation

**Files:**
- Create: `asset-management/src/app/features/locations/locations.routes.ts`
- Create: `asset-management/src/app/features/locations/pages/locations-list/locations-list.ts`
- Create: `asset-management/src/app/features/locations/pages/locations-list/locations-list.html`
- Create: `asset-management/src/app/features/locations/pages/locations-list/locations-list.scss`
- Create: `asset-management/src/app/features/locations/pages/locations-list/locations-list.spec.ts`
- Modify: `asset-management/src/app/app.routes.ts`, `app.ts`, `app.breadcrumb.spec.ts`, and `app.routes.spec.ts`
- Modify: `asset-management/public/i18n/en.json` and `ar.json`
- Modify: `asset-management/src/styles.scss` to apply the existing RTL body rule to the `html[dir="rtl"]` locale attribute.

- [x] **Step 1: Write failing page and route tests** for the registered `/locations` lazy route, route-aware breadcrumb, rendered seeded location rows/counts, search, create/edit, delete confirmation, blocked-delete feedback, and retryable load/save errors.
- [x] **Step 2: Run focused Locations and shell tests**; verify the route, page, and navigation are absent.
- [x] **Step 3: Implement the list page** using the existing PrimeNG `p-table`, search input, and `p-dialog` patterns. Store list/loading/error/dialog state locally; call `getDirectory(search)` for reads. Put create/edit in the dialog using a required trimmed-name form. Keep entered values after save errors.
- [x] **Step 4: Implement delete confirmation** with a localized dialog. On confirmation, call `LocationsService.deleteLocation`; show a localized in-use explanation for the guarded error and reload counts after success.
- [x] **Step 5: Implement page states** for loading, retryable data-source error, an empty catalog with an Add action, and a no-search-results state with Clear Search.
- [x] **Step 6: Register navigation.** Add a lazy `/locations` route before the wildcard route; change the shell's Locations anchor to `routerLink="/locations"` and close mobile navigation on click; extend `breadcrumbKey` and its test for `/locations`.
- [x] **Step 7: Add English and Arabic translations** for title/description, search, location name, asset/employee counts, create/edit/delete actions, validation, duplicate name, in-use deletion, empty/loading/error/retry, and confirmation copy.
- [x] **Step 8: Run focused tests, the full test suite, and build.** Commands:

```powershell
Set-Location D:\Asset-Management\asset-management
& .\node_modules\.bin\ng.cmd test --watch=false --include src/app/features/locations/pages/locations-list/locations-list.spec.ts
& .\node_modules\.bin\ng.cmd test --watch=false
& .\node_modules\.bin\ng.cmd build
```

Expected: all tests pass, build exits 0. Report the existing initial-bundle budget warning if it remains; do not expand this task into bundle optimization.
- [x] **Step 9: Verify in the browser** that `/locations` loads, seeded counts match assets and People, create/rename updates selection labels, in-use delete is blocked, unused delete succeeds, asset/Dashboard legacy name links still filter correctly, and Arabic RTL has no clipped table controls.
- [x] **Step 10: Commit** the Locations page, routes, navigation, translations, and tests.

## Task 6: Read All Asset Pages in Aggregate Views

**Files:**
- Create: `asset-management/src/app/features/assets/services/get-all-assets.ts`
- Create: `asset-management/src/app/features/assets/services/get-all-assets.spec.ts`
- Modify: `asset-management/src/app/features/locations/services/locations.service.ts` and `.spec.ts`
- Modify: `asset-management/src/app/features/dashboard/services/dashboard.service.ts` and `.spec.ts`
- Modify: `asset-management/src/app/features/people/services/people.service.ts` and `.spec.ts`
- Modify: `asset-management/src/app/app.routes.spec.ts`

**Requirements:**
- Aggregate consumers read every result page from `AssetDataSource`, preserving each consumer's existing filters and sort order.
- Requests remain bounded to 1000 records per page and continue until the source-reported total is covered.
- Location counts and the delete guard, Dashboard totals/distributions, and People assigned-asset counts/details include assets beyond the first page.
- Route tests assert `/locations` is registered before the wildcard redirect.

- [x] **Step 1: Add failing tests** proving the shared asset-page reader combines two pages, a second-page asset blocks location deletion, Dashboard totals and location distribution include second-page assets, People assigned-asset calculations include second-page assignments, and route tests enforce Locations-before-wildcard order.
- [x] **Step 2: Run focused RED tests** and confirm they expose first-page-only aggregation or missing route-order coverage.
- [x] **Step 3: Implement a shared paginated asset reader** that requests 1000-row pages sequentially until the source-reported total is covered and propagates source errors.
- [x] **Step 4: Use the reader** in LocationsService, DashboardService, and PeopleService without changing their query semantics or result ordering.
- [x] **Step 5: Run the helper and all affected service tests, the complete suite, and the build.**
- [x] **Step 6: Commit** the helper, consumer updates, pagination tests, and route-order assertion.

## Task 7: Preserve People Responsiveness and Location-Load Errors

**Files:**
- Modify: `asset-management/src/app/features/people/pages/people-list/people-list.html`, `.scss`, and `.spec.ts`
- Modify: `asset-management/src/app/features/people/pages/person-details/person-details.html`, `.scss`, and `.spec.ts`
- Modify: `asset-management/src/app/features/people/components/person-form/person-form.ts`, `.html`, and `.spec.ts`
- Modify: `asset-management/public/i18n/en.json` and `ar.json`

**Requirements:**
- Keep the People directory and employee asset table horizontally scrollable at narrow widths without expanding the document or clipping controls.
- Distinguish a failed location-catalog request from a genuinely empty catalog in the Person form.
- Show localized load-error and retry feedback, keep saving disabled until locations load successfully, and never submit an unlinked person after catalog-load failure.

- [ ] **Step 1: Add failing tests** for People list/details table scroll wrappers, and for PersonForm showing a location-load error, blocking save, and recovering after retry.
- [ ] **Step 2: Run focused RED tests** and confirm the wrappers and load-error state are absent.
- [ ] **Step 3: Add scroll wrappers** around both wide People tables with horizontal overflow and preserve existing table widths/alignment.
- [ ] **Step 4: Add PersonForm location loading/error state** with localized retry, explicit empty-catalog messaging, and save/select guards while loading or failed.
- [ ] **Step 5: Run focused People tests, the complete suite, and the build; verify both tables at 375px in browser and verify the form retry path.**
- [ ] **Step 6: Commit** the People responsive wrappers, location-load handling, translations, and tests.

## Plan Self-Review

- **Spec coverage:** Catalog CRUD and duplicate prevention: Tasks 1 and 5. Stable IDs and forms/views: Tasks 2 and 3. Usage counts and protected deletion: Tasks 4 and 6. Route, shell, localization, states, RTL/LTR, and browser validation: Tasks 5 and 7. Legacy URL compatibility: Task 2.
- **Placeholder scan:** No TBD/TODO implementation steps; each task names files, expected behavior, and focused commands.
- **Type consistency:** The single stored reference is `locationId`; Asset and People query filters contain IDs; location directory counts use all asset pages and all People; Dashboard labels use catalog names and filter values use IDs.
- **Execution boundary:** Implementation is proceeding on `feat/locations`. The design spec is committed at `14f83d2`; prior People table changes are isolated in `e3f8b6d`, and unrelated `.vscode/` content remains out of scope.
