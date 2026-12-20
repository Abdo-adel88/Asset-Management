# Maintenance Work Orders Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a localized, mock-backed `/maintenance` page for creating, searching, filtering, and updating work orders linked to existing assets.

**Architecture:** Add a feature-local work-order model, data-source interface/mock, and service that joins work orders with existing assets. A standalone lazy-loaded page owns query, loading, and modal form state; it uses the existing shell, PrimeNG, Transloco, and app-level mock-provider patterns.

**Tech Stack:** Angular standalone components, TypeScript, RxJS, PrimeNG 22.1.6, Transloco, Vitest through Angular CLI, pnpm.

## Global Constraints

- Do not add a backend contract or dependency.
- Work-order lifecycle state is independent of `Asset.status`; work-order operations must not implicitly change asset availability.
- Provide loading, retryable error, empty-catalog, no-filter-results, validation, and save-error states. Preserve form values after failed saves.
- Localize new UI copy in English and Arabic and preserve responsive RTL/LTR behavior.
- Do not add technician assignment, work-order history, comments/attachments, notifications, preventive maintenance, API integration, or a details route.
- Frontend controls are not authorization; backend authorization remains necessary if a backend is introduced.

---

## File Map

| File | Responsibility |
|---|---|
| `asset-management/src/app/features/maintenance/models/maintenance.model.ts` | Work-order status, priority, record, asset-option, directory-row, query, and summary types |
| `asset-management/src/app/features/maintenance/services/maintenance-data-source.ts` | Injectable data-source contract |
| `asset-management/src/app/features/maintenance/services/mock-maintenance-data-source.ts` | Deterministic in-memory records and create/update behavior |
| `asset-management/src/app/features/maintenance/services/maintenance.service.ts` | Asset joins, filtering, full-dataset counts, and asset-reference validation |
| `asset-management/src/app/features/maintenance/pages/maintenance-list/maintenance-list.ts` | Loading/query/dialog/form state and actions |
| `asset-management/src/app/features/maintenance/pages/maintenance-list/maintenance-list.html` | Localized list, summary cards, states, and create/edit dialog |
| `asset-management/src/app/features/maintenance/pages/maintenance-list/maintenance-list.scss` | Responsive, theme-token-based layout |
| `asset-management/src/app/features/maintenance/maintenance.routes.ts` | Lazy-loaded feature route |
| `asset-management/src/app/app.routes.ts` | Register `/maintenance` before wildcard redirect |
| `asset-management/src/app/app.routes.spec.ts` | Assert maintenance route registration/order |
| `asset-management/src/app/app.ts` | Route the Operations navigation item and show Maintenance breadcrumb |
| `asset-management/src/app/app.config.ts` | Bind `MAINTENANCE_DATA_SOURCE` to the mock implementation |
| `asset-management/public/i18n/en.json` | English maintenance labels and messages |
| `asset-management/public/i18n/ar.json` | Arabic maintenance labels and messages |

Tests live beside the production files as `*.spec.ts`, matching current feature conventions.

## Shared Interfaces

Use these exact domain contracts across tasks:

```ts
export type WorkOrderStatus = 'open' | 'inProgress' | 'completed' | 'cancelled';
export type MaintenancePriority = 'low' | 'medium' | 'high' | 'urgent';

export interface MaintenanceWorkOrder {
  id: string;
  assetId: string;
  title: string;
  description: string;
  priority: MaintenancePriority;
  status: WorkOrderStatus;
  reportedAt: string;
  scheduledFor?: string;
  resolutionNote?: string;
}

export interface MaintenanceWorkOrderRow extends MaintenanceWorkOrder {
  assetTag: string;
  assetName: string;
}

export interface MaintenanceQuery {
  search: string;
  statuses: WorkOrderStatus[];
  priorities: MaintenancePriority[];
}

export interface MaintenanceSummary {
  total: number;
  open: number;
  inProgress: number;
  completed: number;
}

export interface MaintenanceDirectory {
  summary: MaintenanceSummary;
  assets: MaintenanceAssetOption[];
  workOrders: MaintenanceWorkOrderRow[];
}

export interface MaintenanceAssetOption {
  id: string;
  assetTag: string;
  name: string;
}
```

The source contract exposes `getWorkOrders(): Observable<MaintenanceWorkOrder[]>`,
`createWorkOrder(input: Omit<MaintenanceWorkOrder, 'id'>): Observable<MaintenanceWorkOrder>`,
and `updateWorkOrder(id: string, changes: Partial<Omit<MaintenanceWorkOrder, 'id'>>): Observable<MaintenanceWorkOrder>`.
The service exposes `getDirectory(query: MaintenanceQuery): Observable<MaintenanceDirectory>` including all current asset options,
`createWorkOrder(input: Omit<MaintenanceWorkOrder, 'id'>): Observable<MaintenanceWorkOrder>`,
and `updateWorkOrder(id: string, changes: Partial<Omit<MaintenanceWorkOrder, 'id'>>): Observable<MaintenanceWorkOrder>`.

Search is trimmed and case-insensitive across work-order title/description and joined asset tag/name. Status and priority filters combine with AND; multiple values in either filter combine with OR. Summary counts always use the full unfiltered work-order dataset.

---

### Task 1: Work-Order Model and Mock Data Source

**Files:**
- Create: `asset-management/src/app/features/maintenance/models/maintenance.model.ts`
- Create: `asset-management/src/app/features/maintenance/services/maintenance-data-source.ts`
- Create: `asset-management/src/app/features/maintenance/services/mock-maintenance-data-source.ts`
- Test: `asset-management/src/app/features/maintenance/services/mock-maintenance-data-source.spec.ts`

**Interfaces:**
- Produces the shared domain contracts above and `MAINTENANCE_DATA_SOURCE`.
- Seed four deterministic work orders with IDs `wo-seed-1` through `wo-seed-4`, referencing existing mock asset IDs `asset-1`, `asset-3`, `asset-5`, and `asset-7`; cover open, in-progress, completed, and cancelled once each. Keep newly created IDs on the separate `wo-<incrementing number>` sequence.

- [ ] **Step 1: Write mock-source tests**

Test that the source returns seeded work orders, returns cloned records, creates with an incrementing stable ID, updates an existing record, and reports a missing ID on update. For example:

```ts
it('creates and updates work orders with stable IDs', async () => {
  const source = TestBed.inject(MockMaintenanceDataSource);
  const input = {
    assetId: 'asset-1',
    title: 'Replace battery',
    description: 'Battery no longer holds charge.',
    priority: 'high' as const,
    status: 'open' as const,
    reportedAt: '2026-12-20',
  };
  const created = await firstValueFrom(source.createWorkOrder(input));
  expect(created.id).toBe('wo-1');
  expect((await firstValueFrom(source.updateWorkOrder(created.id, { status: 'inProgress' }))).status)
    .toBe('inProgress');
});
```

- [ ] **Step 2: Run the focused source test and confirm it fails**

Run: `cd asset-management; pnpm exec ng test --watch=false --include src/app/features/maintenance/services/mock-maintenance-data-source.spec.ts`

Expected: FAIL because the feature types and source do not exist yet.

- [ ] **Step 3: Define the model and injectable source interface**

Add the shared types, `MAINTENANCE_DATA_SOURCE` token, and the exact source signatures. Keep optional date/note fields optional; do not add fields beyond the approved spec.

- [ ] **Step 4: Implement the deterministic mock source**

Store records in a private array, return cloned records from reads/writes, prepend newly created records with `wo-<incrementing number>` IDs, and return `throwError` with `Work order not found` for unknown update IDs. Seed records only with valid fields and existing asset IDs.

- [ ] **Step 5: Run the source test and commit**

Run the focused command from Step 2. Expected: PASS.

```powershell
git add asset-management/src/app/features/maintenance
git commit -m "feat(maintenance): add work order mock source"
```

### Task 2: Maintenance Service and Query Behavior

**Files:**
- Create: `asset-management/src/app/features/maintenance/services/maintenance.service.ts`
- Test: `asset-management/src/app/features/maintenance/services/maintenance.service.spec.ts`

**Interfaces:**
- Consumes: `MAINTENANCE_DATA_SOURCE`, `ASSET_DATA_SOURCE`, and `getAllAssets`.
- Produces: the exact `MaintenanceDirectory` and service methods in Shared Interfaces.

- [ ] **Step 1: Write failing service tests**

Use a small set of work orders and assets from the existing `Asset` model. Cover joined asset labels, all assets being available as form options even when they have no linked order, full-dataset summary counts despite active filters, trimmed case-insensitive search across title/description/asset tag/name, AND across status and priority categories, OR within a category, and create/update rejection for unknown assets. Example:

```ts
it('keeps global summary counts independent of query filters', async () => {
  const directory = await firstValueFrom(service.getDirectory({
    search: '',
    statuses: ['open'],
    priorities: [],
  }));
  expect(directory.workOrders.every((row) => row.status === 'open')).toBe(true);
  expect(directory.summary.total).toBe(3);
});
```

- [ ] **Step 2: Run the focused service test and confirm it fails**

Run: `cd asset-management; pnpm exec ng test --watch=false --include src/app/features/maintenance/services/maintenance.service.spec.ts`

Expected: FAIL because `MaintenanceService` is not implemented.

- [ ] **Step 3: Implement list joining, filtering, and summary derivation**

Use `getAllAssets` with an unfiltered query (empty search/filter arrays, `createdAt`, ascending, page 1, page size 1000), combine its result with the work-order source, and expose every asset as an ID/tag/name form option. Resolve each order to `assetTag` and `assetName`. If a seeded or stored work order points at no asset, fail the directory request explicitly rather than hiding or fabricating an asset. Derive summary counts before applying the query.

- [ ] **Step 4: Implement create/update reference validation**

Resolve the asset ID through `ASSET_DATA_SOURCE.getAsset`. Reject an unknown asset with `throwError(() => new Error('Asset not found'))`; otherwise delegate to the source. For updates, first reject unknown work-order IDs and validate the changed `assetId` or the existing asset reference before updating.

- [ ] **Step 5: Run the focused service test and commit**

Run the focused command from Step 2. Expected: PASS.

```powershell
git add asset-management/src/app/features/maintenance/services
git commit -m "feat(maintenance): add work order service"
```

### Task 3: Maintenance List and Reactive Form

**Files:**
- Create: `asset-management/src/app/features/maintenance/pages/maintenance-list/maintenance-list.ts`
- Create: `asset-management/src/app/features/maintenance/pages/maintenance-list/maintenance-list.html`
- Create: `asset-management/src/app/features/maintenance/pages/maintenance-list/maintenance-list.scss`
- Test: `asset-management/src/app/features/maintenance/pages/maintenance-list/maintenance-list.spec.ts`

**Interfaces:**
- Consumes: `MaintenanceService.getDirectory`, `.createWorkOrder`, and `.updateWorkOrder`.
- Produces: a standalone list page with reactive create/edit form and retryable states.

- [ ] **Step 1: Write page behavior tests**

Test initial loading state, successful list rendering from a service stub, error plus retry, status/priority/search query updates, opening create/edit with correct form defaults, required validation, successful save closing the dialog with success feedback, status-change confirmation, update payloads containing only changed fields, and failed save retaining entered values and showing an error. Add one explicit test that a failed update leaves the edit dialog open.

- [ ] **Step 2: Run the focused page test and confirm it fails**

Run: `cd asset-management; pnpm exec ng test --watch=false --include src/app/features/maintenance/pages/maintenance-list/maintenance-list.spec.ts`

Expected: FAIL because the standalone page does not exist.

- [ ] **Step 3: Implement the standalone page state and operations**

Keep query, result, summary, loading/error, dialog, edit target, status-confirmation, saving, success, and save-error state local to the page. Use a typed reactive `FormGroup` with required asset, title, description, priority, status, and reported date controls; scheduled date and resolution note are optional. Default new orders to `open`, set reported date to today's local ISO date, and reset dirty/touched state only after successful save. On edits, patch all current values and submit only changed fields. Confirm changed statuses before persistence. On failed saves, retain the form and display a localized error key; on success, show a localized live-region message.

- [ ] **Step 4: Implement list, filters, states, summary, and dialog template**

Use PrimeNG table, select, multi-select, dialog, button, and input modules already installed. Include title/description, asset tag/name, priority, reported date, status, and edit action columns. Search and both multi-value filters update the service query; loading, retryable error, no-orders, and no-results states are distinct. Summary cards display unfiltered counts and are informational, not tied to filtered results. Do not add delete or details navigation.

- [ ] **Step 5: Style and run focused page tests**

Use existing CSS variables and responsive flex/grid patterns. Ensure table overflow is contained on small screens and form controls remain usable in RTL. Run the focused command from Step 2. Expected: PASS.

### Task 4: Routes, Shell, Providers, and Localization

**Files:**
- Create: `asset-management/src/app/features/maintenance/maintenance.routes.ts`
- Modify: `asset-management/src/app/app.routes.ts`
- Modify: `asset-management/src/app/app.routes.spec.ts`
- Modify: `asset-management/src/app/app.ts`
- Modify: `asset-management/src/app/app.config.ts`
- Modify: `asset-management/public/i18n/en.json`
- Modify: `asset-management/public/i18n/ar.json`

**Interfaces:**
- Consumes: `MaintenanceList`, `MAINTENANCE_DATA_SOURCE`, and `MockMaintenanceDataSource`.
- Produces: lazy `/maintenance` navigation and complete localized maintenance copy.

- [ ] **Step 1: Add a failing route-order test**

Assert that `routes` contains a `maintenance` route with `loadChildren`, and that its index is less than the wildcard route index. Run `cd asset-management; pnpm exec ng test --watch=false --include src/app/app.routes.spec.ts`; expected: the new assertion fails.

- [ ] **Step 2: Add the feature route and register it**

Create `MAINTENANCE_ROUTES` with an empty-path `loadComponent` for `MaintenanceList`. Register a lazy `maintenance` route before `**` in `app.routes.ts`.

- [ ] **Step 3: Wire the shell and mock provider**

Change the existing Maintenance anchor in `app.ts` to `routerLink="/maintenance"` with active styling and mobile-nav close behavior consistent with other entries. Add `/maintenance` to the breadcrumb getter. Add the token and mock-source provider to `app.config.ts` following the existing location/people registrations.

- [ ] **Step 4: Add complete English and Arabic dictionaries**

Add matching `maintenance` keys to both JSON files for page title/description, add/edit/save, search, filters, summary labels, table columns, all statuses/priorities, form labels/validation, loading/retry/error, empty/no-results, save failure, save success, and status-change confirmation. Use parameterized text only if the page actually supplies the parameter. Keep keys symmetrical across locales.

- [ ] **Step 5: Run route tests and validate locale JSON**

Run `cd asset-management; pnpm exec ng test --watch=false --include src/app/app.routes.spec.ts`; expected: PASS. Parse both translation files with `Get-Content public/i18n/en.json | ConvertFrom-Json` and the equivalent Arabic command; expected: both parse without errors.

### Task 5: Integrated Verification and Completion

**Files:**
- Modify only files from Tasks 1-4 if verification finds a defect.

- [ ] **Step 1: Run all maintenance-focused tests**

Run `cd asset-management; pnpm exec ng test --watch=false --include "src/app/features/maintenance/**/*.spec.ts" --include src/app/app.routes.spec.ts`. Expected: all included tests pass.

- [ ] **Step 2: Build the Angular app**

Run `cd asset-management; pnpm run build`. Expected: production build succeeds without type/template errors.

- [ ] **Step 3: Verify browser route and core behavior**

Open `/maintenance` through the shell and verify seeded rows show asset tags/names; search and status/priority filters combine; create and edit work orders; switch English/Arabic and inspect LTR/RTL at desktop and mobile widths. Confirm asset statuses stay unchanged after work-order updates. Verify invalid asset references, forced load errors/retry, validation, and failed-save value preservation in the focused service/page tests.

- [ ] **Step 4: Run relevant existing regression tests**

Run `cd asset-management; pnpm exec ng test --watch=false --include src/app/app.routes.spec.ts --include src/app/features/assets/services/mock-asset-data-source.spec.ts --include src/app/features/locations/services/mock-location-data-source.spec.ts`. Expected: all route, asset, and location tests pass.

- [ ] **Step 5: Review and commit the completed feature**

Inspect `git diff --check` and `git status --short`; stage only maintenance feature files, shell/routes/config changes, translations, and relevant tests. Do not stage unrelated existing worktree files. Commit with `feat(maintenance): add work order management`.

---

## Self-Review

- **Spec coverage:** Route/navigation (Task 4); mock model/data-source/service (Tasks 1-2); search/filter/global summaries (Task 2); create/edit/status/priority (Task 3); loading/error/empty/form preservation (Task 3); localization/responsive RTL/LTR (Tasks 3-4); independent asset status, invalid references, route/build/tests (Tasks 2-5); deferred capabilities are explicitly excluded in Global Constraints.
- **Placeholder scan:** No TBD/TODO instructions or unspecified test steps remain.
- **Type consistency:** The model contracts, source signatures, service signatures, page methods, and seeded IDs are shared consistently throughout all tasks.
