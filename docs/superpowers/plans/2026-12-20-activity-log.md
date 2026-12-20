# Activity Log Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a bilingual Activity page that displays clearly distinguished sample entries and successful in-session changes to assets, people, locations, and maintenance work orders.

**Architecture:** A root-provided `ActivityLogService` owns sample and session events in memory. Existing write paths record successful mutations through this service; a lazy-loaded Activity feature reads its signal, filters and paginates the feed, and links to the relevant feature page. Events contain metadata and changed field names only, and are not persisted.

**Tech Stack:** Angular 22, TypeScript, RxJS, Transloco, PrimeNG, Vitest.

## Global Constraints

- Session events exist only in memory and disappear when the application is reloaded. Do not add local storage, an API contract, or persistence.
- Sample entries are illustrative, visibly labeled, and not represented as recovered historical changes.
- Store event metadata and changed field names only; never include previous or updated field values.
- Do not log reads, failed writes, or unsupported deletion actions.
- Do not add export, comments, notifications, permissions, retention controls, or changes to existing feature workflows.

---

## File Map

- Create `src/app/core/activity.model.ts` for event, entity, action, and recording-input types.
- Create `src/app/core/activity-log.service.ts` for the signal-backed in-memory event collection, sample entries, and event recording.
- Modify `src/app/features/assets/services/mock-asset-data-source.ts` and its spec to record successful asset creates/updates.
- Modify `src/app/features/people/services/people.service.ts` and its spec to record successful person creates/updates without duplicate asset events during name synchronization.
- Modify `src/app/features/locations/services/locations.service.ts` and its spec to record successful location creates/updates/deletes.
- Modify `src/app/features/maintenance/services/maintenance.service.ts` and its spec to record successful work-order creates/updates.
- Create `src/app/features/activity/activity.routes.ts` and `src/app/features/activity/pages/activity-list/activity-list.{ts,html,scss}` for the Activity page.
- Modify `src/app/app.routes.ts`, `src/app/app.ts`, and `src/app/app.breadcrumb.spec.ts` to register the route, navigation item, and breadcrumb.
- Modify `public/i18n/en.json` and `public/i18n/ar.json` for Activity labels and state copy.
- Create `src/app/features/activity/pages/activity-list/activity-list.spec.ts` for feed behavior and rendering.

## Task 1: Create the activity event model and in-memory log

**Files:**
- Create: `asset-management/src/app/core/activity.model.ts`
- Create: `asset-management/src/app/core/activity-log.service.ts`
- Create: `asset-management/src/app/core/activity-log.service.spec.ts`

**Interfaces:**
- `ActivityEntityType`: `'asset' | 'person' | 'location' | 'workOrder'`
- `ActivityAction`: `'created' | 'updated' | 'deleted'`
- `ActivityEvent`: `id`, `entityType`, `entityId`, `entityName`, `action`, `actorName`, `occurredAt`, optional `changedFields`, and `isSample`.
- `NewActivityEvent`: `Omit<ActivityEvent, 'id' | 'actorName' | 'isSample' | 'occurredAt'> & { occurredAt?: string }`.
- `ActivityLogService.events`: read-only Angular signal of newest-first `ActivityEvent[]`.
- `ActivityLogService.record(event: NewActivityEvent): void`: prepend a generated current-session event with actor `Nour Salah` and `isSample: false`.

- [x] **Step 1: Write failing service tests** for the initial sample markers and newest-first insertion.

```ts
it('marks illustrative entries as samples and prepends recorded events', () => {
  const service = TestBed.inject(ActivityLogService);
  const sampleIds = service.events().filter((event) => event.isSample).map((event) => event.id);

  service.record({
    entityType: 'asset',
    entityId: 'asset-new',
    entityName: 'Test laptop',
    action: 'created',
  });

  expect(service.events()[0]).toMatchObject({
    entityType: 'asset',
    entityId: 'asset-new',
    entityName: 'Test laptop',
    action: 'created',
    actorName: 'Nour Salah',
    isSample: false,
  });
  expect(service.events().filter((event) => event.isSample).map((event) => event.id)).toEqual(sampleIds);
});
```

- [x] **Step 2: Run the focused test and confirm it fails** because the model and service do not exist.

Run from `D:\Asset-Management\asset-management`:

```powershell
.\node_modules\.bin\ng.cmd test --watch=false --include=src/app/core/activity-log.service.spec.ts
```

Expected: FAIL with unresolved `ActivityLogService` imports.

- [x] **Step 3: Add the typed model and root service.** Define at least one illustrative sample for each entity type, use fixed ISO timestamps for those samples, mark each `isSample: true`, and never encode old/new field values. Generate unique session IDs inside `record`; use the supplied timestamp only when provided and otherwise use the current ISO timestamp.

```ts
export type ActivityEntityType = 'asset' | 'person' | 'location' | 'workOrder';
export type ActivityAction = 'created' | 'updated' | 'deleted';

export interface ActivityEvent {
  id: string;
  entityType: ActivityEntityType;
  entityId: string;
  entityName: string;
  action: ActivityAction;
  actorName: string;
  occurredAt: string;
  changedFields?: string[];
  isSample: boolean;
}

export type NewActivityEvent = Omit<
  ActivityEvent,
  'id' | 'actorName' | 'isSample' | 'occurredAt'
> & { occurredAt?: string };

@Injectable({ providedIn: 'root' })
export class ActivityLogService {
  private readonly eventState = signal<ActivityEvent[]>(SAMPLE_ACTIVITY_EVENTS);
  readonly events = this.eventState.asReadonly();
  private nextId = 0;

  record(event: NewActivityEvent): void {
    const recorded: ActivityEvent = {
      ...event,
      id: `activity-${Date.now()}-${this.nextId++}`,
      actorName: 'Nour Salah',
      occurredAt: event.occurredAt ?? new Date().toISOString(),
      isSample: false,
    };
    this.eventState.update((events) => [recorded, ...events]);
  }
}
```

- [x] **Step 4: Run the focused test and confirm it passes.**

Run:

```powershell
.\node_modules\.bin\ng.cmd test --watch=false --include=src/app/core/activity-log.service.spec.ts
```

Expected: PASS for sample marking and newest-first recording.

- [x] **Step 5: Commit the model, service, and tests.**

```powershell
git add src/app/core/activity.model.ts src/app/core/activity-log.service.ts src/app/core/activity-log.service.spec.ts
git commit -m "feat(activity): add in-memory activity log" -m "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
```

## Task 2: Record asset and person changes

**Files:**
- Modify: `asset-management/src/app/features/assets/services/mock-asset-data-source.ts`
- Modify: `asset-management/src/app/features/assets/services/mock-asset-data-source.spec.ts`
- Modify: `asset-management/src/app/features/people/services/people.service.ts`
- Modify: `asset-management/src/app/features/people/services/people.service.spec.ts`

**Interfaces:**
- Consume `ActivityLogService.record(NewActivityEvent): void`.
- Asset events use `entityType: 'asset'`, the asset ID/name, and action `created` or `updated`.
- Person events use `entityType: 'person'`, the person ID/name, and action `created` or `updated`.
- Update events list only fields whose values changed; do not include field values.

- [x] **Step 1: Add failing tests** asserting that successful asset/person create and update operations each add exactly one correctly identified non-sample event, and duplicate-tag/duplicate-identity failures add none.

```ts
const sessionEvents = () => TestBed.inject(ActivityLogService).events().filter((event) => !event.isSample);

it('records a successful asset create but not a rejected duplicate tag', async () => {
  const source = TestBed.inject(MockAssetDataSource);
  const before = sessionEvents().length;

  await firstValueFrom(source.createAsset(validAssetInput));
  expect(sessionEvents()).toHaveLength(before + 1);
  expect(sessionEvents()[0]).toMatchObject({
    entityType: 'asset',
    entityName: validAssetInput.name,
    action: 'created',
  });

  await expect(firstValueFrom(source.createAsset(validAssetInput))).rejects.toThrow();
  expect(sessionEvents()).toHaveLength(before + 1);
});
```

For people, use the existing `PeopleService` tests and duplicate identity test fixtures; assert the same event count invariant around `createPerson` and `updatePerson`.

- [x] **Step 2: Run the focused specs and confirm the new assertions fail.**

Run:

```powershell
.\node_modules\.bin\ng.cmd test --watch=false --include=src/app/features/assets/services/mock-asset-data-source.spec.ts --include=src/app/features/people/services/people.service.spec.ts
```

Expected: FAIL because successful writes do not yet record activity.

- [x] **Step 3: Instrument the existing successful write paths.** Inject `ActivityLogService` in the asset mock source; record after uniqueness/existence validation and state mutation for create/update. Inject it in `PeopleService`; record only after the people source emits the successful create/update result, including after any assigned-person-name synchronization succeeds. Compare old/new values to produce changed field names, excluding identifiers and timestamps; do not log an asset update from `updateAssignedPersonName`.

```ts
this.activityLog.record({
  entityType: 'person',
  entityId: created.id,
  entityName: created.name,
  action: 'created',
  occurredAt: new Date().toISOString(),
});
```

For updates, pass the actual changed field names as `changedFields`; retain the existing write result and error behavior.

- [x] **Step 4: Run both focused specs and confirm they pass.**

Run:

```powershell
.\node_modules\.bin\ng.cmd test --watch=false --include=src/app/features/assets/services/mock-asset-data-source.spec.ts --include=src/app/features/people/services/people.service.spec.ts
```

Expected: PASS, including duplicate failures producing no events.

- [x] **Step 5: Add and run a name-synchronization regression test.** Update a person's name when the person owns an asset; assert exactly one person update event and no asset update event.

```ts
expect(sessionEvents().map((event) => event.entityType)).toEqual(['person']);
```

Run the same focused specs; expected: PASS.

- [x] **Step 6: Commit the asset/person event integration.**

```powershell
git add src/app/features/assets/services/mock-asset-data-source.ts src/app/features/assets/services/mock-asset-data-source.spec.ts src/app/features/people/services/people.service.ts src/app/features/people/services/people.service.spec.ts
git commit -m "feat(activity): log asset and person changes" -m "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
```

## Task 3: Record location and work-order changes

**Files:**
- Modify: `asset-management/src/app/features/locations/services/locations.service.ts`
- Modify: `asset-management/src/app/features/locations/services/locations.service.spec.ts`
- Modify: `asset-management/src/app/features/maintenance/services/maintenance.service.ts`
- Modify: `asset-management/src/app/features/maintenance/services/maintenance.service.spec.ts`

**Interfaces:**
- Consume the same `ActivityLogService.record(NewActivityEvent): void`.
- Location events use the location ID/name; work-order events use the work-order ID/title.
- Log location deletion only after `LOCATION_DATA_SOURCE.deleteLocation` succeeds.

- [x] **Step 1: Add failing tests** for successful location create/update/delete and maintenance create/update; assert invalid references, in-use location deletion, and rejected source writes leave the session event count unchanged.

```ts
const events = () => TestBed.inject(ActivityLogService).events().filter((event) => !event.isSample);

it('records a successful location deletion and not an in-use deletion', async () => {
  const before = events().length;
  await firstValueFrom(service.deleteLocation('loc-unused'));
  expect(events()).toHaveLength(before + 1);
  expect(events()[0]).toMatchObject({
    entityType: 'location',
    entityId: 'loc-unused',
    action: 'deleted',
  });

  await expect(firstValueFrom(service.deleteLocation('loc-in-use'))).rejects.toThrow();
  expect(events()).toHaveLength(before + 1);
});
```

Build the maintenance cases with the existing asset and work-order fixtures; invalid asset IDs must not create an event.

- [x] **Step 2: Run the focused specs and confirm the new assertions fail.**

Run:

```powershell
.\node_modules\.bin\ng.cmd test --watch=false --include=src/app/features/locations/services/locations.service.spec.ts --include=src/app/features/maintenance/services/maintenance.service.spec.ts
```

Expected: FAIL because successful writes do not yet record activity.

- [x] **Step 3: Add logging after successful source emissions.** In `LocationsService`, record create/update events in the successful source result and retain the resolved location name when deleting; record delete only after the delete observable completes successfully. In `MaintenanceService`, record create/update events after the work-order source emits; resolve the updated title from the returned work order and include only fields that actually changed.

```ts
return sourceWrite$.pipe(
  tap((location) =>
    this.activityLog.record({
      entityType: 'location',
      entityId: location.id,
      entityName: location.name,
      action: 'created',
      occurredAt: new Date().toISOString(),
    }),
  ),
);
```

Use the RxJS `tap` operator for successful emissions; do not catch or convert source errors.

- [x] **Step 4: Run the focused specs and confirm they pass.**

Run:

```powershell
.\node_modules\.bin\ng.cmd test --watch=false --include=src/app/features/locations/services/locations.service.spec.ts --include=src/app/features/maintenance/services/maintenance.service.spec.ts
```

Expected: PASS, including no events for validation failures or failed writes.

- [x] **Step 5: Commit the location/maintenance event integration.**

```powershell
git add src/app/features/locations/services/locations.service.ts src/app/features/locations/services/locations.service.spec.ts src/app/features/maintenance/services/maintenance.service.ts src/app/features/maintenance/services/maintenance.service.spec.ts
git commit -m "feat(activity): log location and work order changes" -m "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
```

## Task 4: Build the Activity page and wire navigation

**Files:**
- Create: `asset-management/src/app/features/activity/activity.routes.ts`
- Create: `asset-management/src/app/features/activity/pages/activity-list/activity-list.ts`
- Create: `asset-management/src/app/features/activity/pages/activity-list/activity-list.html`
- Create: `asset-management/src/app/features/activity/pages/activity-list/activity-list.scss`
- Create: `asset-management/src/app/features/activity/pages/activity-list/activity-list.spec.ts`
- Modify: `asset-management/src/app/app.routes.ts`
- Modify: `asset-management/src/app/app.ts`
- Modify: `asset-management/src/app/app.breadcrumb.spec.ts`
- Modify: `asset-management/public/i18n/en.json`
- Modify: `asset-management/public/i18n/ar.json`

**Interfaces:**
- The page injects `ActivityLogService` and reads its `events` signal.
- The page offers search, entity-type and action filters, newest-first order, and PrimeNG table pagination.
- Resolve each event link to `/assets/:id`, `/people/:id`, `/locations`, or `/maintenance` (maintenance and locations have no detail route).

- [x] **Step 1: Add failing route and component tests.** Verify that the activity route is lazy-loaded and the breadcrumb resolves `/activity` to `shell.activity`. Add page tests for search, both filter groups, newest-first display, sample badges, update changed-field labels, empty/no-results states, and route targets.

```ts
it('links events to their available detail or list route', () => {
  expect(component.eventLink(assetEvent)).toBe('/assets/asset-1');
  expect(component.eventLink(personEvent)).toBe('/people/emp-1');
  expect(component.eventLink(locationEvent)).toBe('/locations');
  expect(component.eventLink(workOrderEvent)).toBe('/maintenance');
});
```

- [x] **Step 2: Run the Activity and breadcrumb specs to confirm they fail.**

Run:

```powershell
.\node_modules\.bin\ng.cmd test --watch=false --include=src/app/features/activity/pages/activity-list/activity-list.spec.ts --include=src/app/app.breadcrumb.spec.ts
```

Expected: FAIL because the page and `/activity` route are not registered.

- [x] **Step 3: Implement the standalone lazy-loaded Activity page.** Use signals/computed values for search and filters; filter against entity name, actor, action, entity type, and changed field names; sort by `occurredAt` descending; use PrimeNG table pagination; render sample-vs-session labels and update field names. Format timestamps with `Intl.DateTimeFormat` using `LocaleService.locale()`. Use `RouterLink` to the routes above and provide empty and no-results copy.

- [x] **Step 4: Wire the route, navigation, and breadcrumb.** Add `/activity` before the wildcard route, replace the `href="#"` Activity item with `routerLink="/activity"` and the same active/mobile-close behavior as Maintenance, and return `shell.activity` from `App.breadcrumbKey` for `/activity`.

- [x] **Step 5: Add English and Arabic translations.** Add page title/description, entity and action labels, filter labels, sample/session badges, table headers, changed-fields copy, and empty/no-results messages to `activity` in each locale. Preserve existing keys and ensure `shell.activity` is translated in both files.

- [x] **Step 6: Run the Activity and breadcrumb specs and confirm they pass.**

Run:

```powershell
.\node_modules\.bin\ng.cmd test --watch=false --include=src/app/features/activity/pages/activity-list/activity-list.spec.ts --include=src/app/app.breadcrumb.spec.ts
```

Expected: PASS for routing, filtering, display, and localized states.

- [x] **Step 7: Smoke-test the page in English and Arabic.** Start the development server, open `/activity`, switch the locale to Arabic, verify translated labels and `document.documentElement.dir === 'rtl'`, and check the page at 375px width for horizontal overflow. Switch back to English and verify the layout remains usable.

Run:

```powershell
.\node_modules\.bin\ng.cmd serve --host 127.0.0.1
```

Expected: `/activity` loads; sample entries are visibly marked, an empty search result has its own message, and English/Arabic layouts work without horizontal overflow. Stop the development server after the check.

- [x] **Step 8: Commit the Activity page and app wiring.**

```powershell
git add src/app/features/activity src/app/app.routes.ts src/app/app.ts src/app/app.breadcrumb.spec.ts public/i18n/en.json public/i18n/ar.json
git commit -m "feat(activity): add activity timeline page" -m "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
```

## Task 5: Run full verification

**Files:**
- No new files; run repository verification against the completed feature.

- [x] **Step 1: Run the full test suite.**

Run from `D:\Asset-Management\asset-management`:

```powershell
.\node_modules\.bin\ng.cmd test --watch=false
```

Expected: all tests pass, including the existing asset, people, locations, maintenance, route, and breadcrumb suites.

- [x] **Step 2: Run the production build.**

Run:

```powershell
.\node_modules\.bin\ng.cmd build
```

Expected: build exits successfully. Record any pre-existing bundle-budget warning without expanding the Activity scope to fix unrelated budget configuration.

- [x] **Step 3: Inspect the final diff and repository state.** Confirm only the Activity feature, its integration points, translations, tests, and implementation commits changed. Leave unrelated pre-existing untracked files untouched.
