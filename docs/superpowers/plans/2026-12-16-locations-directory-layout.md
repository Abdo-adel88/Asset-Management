# Locations Directory Layout Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Constrain the Locations directory to a centered desktop layout and use the adjacent space for useful, search-aware totals.

**Architecture:** Keep the existing directory service and derive a small summary from the same `LocationDirectoryRow[]` signal used by the table. Place the directory and summary in a responsive two-column wrapper, stack them on narrow screens, and localize the summary labels with the existing Transloco dictionaries.

**Tech Stack:** Angular 22 standalone components and signals, PrimeNG 22.1.6, Transloco, SCSS, and the existing Vitest-based Angular test runner.

## Global Constraints

- “Do not add a chart or a new data source.”
- “Do not show totals from stale rows while a request is loading or has failed.”
- “When a successful search has no matches, show zero totals in the summary.”
- “Localize the summary labels in English and Arabic and preserve RTL behavior.”
- “Keep all existing create, edit, delete, and search behavior unchanged.”
- New location analytics, charts, sorting, or filtering controls remain out of scope.

## File Map

| File | Responsibility |
|---|---|
| `asset-management/src/app/features/locations/pages/locations-list/locations-list.ts` | Derive summary counts from current rows while suppressing stale values during loading/errors. |
| `asset-management/src/app/features/locations/pages/locations-list/locations-list.html` | Add the responsive content wrapper and localized summary card beside the existing directory. |
| `asset-management/src/app/features/locations/pages/locations-list/locations-list.scss` | Set the centered max-width, desktop columns, summary styling, and narrow-screen stack. |
| `asset-management/src/app/features/locations/pages/locations-list/locations-list.spec.ts` | Cover totals, search/empty results, and suppression of stale values. |
| `asset-management/public/i18n/en.json` | Add English summary labels. |
| `asset-management/public/i18n/ar.json` | Add Arabic summary labels. |

## Task 1: Add a Search-Aware Summary Beside the Directory

**Files:**
- Modify: `asset-management/src/app/features/locations/pages/locations-list/locations-list.spec.ts`
- Modify: `asset-management/src/app/features/locations/pages/locations-list/locations-list.ts`
- Modify: `asset-management/src/app/features/locations/pages/locations-list/locations-list.html`
- Modify: `asset-management/src/app/features/locations/pages/locations-list/locations-list.scss`
- Modify: `asset-management/public/i18n/en.json`
- Modify: `asset-management/public/i18n/ar.json`

**Interfaces:**
- Consumes: `rows: Signal<LocationDirectoryRow[]>`, `loading: Signal<boolean>`, and `error: Signal<string>` already exposed by `LocationsList`.
- Produces: `summary: Signal<{ locationCount: number; assetCount: number; employeeCount: number } | null>`. It returns `null` while loading or after an error; otherwise it aggregates the currently displayed rows.
- Template selectors: `.location-summary`, `.summary-values`, and `.summary-value` are used by the component tests.

- [ ] **Step 1: Add failing summary tests and test translations**

In the `LocationsTestTranslocoLoader` dictionary in `locations-list.spec.ts`, add:

```ts
summaryTitle: 'Location summary',
summaryLocations: 'Locations',
summaryAssets: 'Assigned assets',
summaryPeople: 'People',
```

Add these tests to the existing `LocationsList` suite:

```ts
it('renders summary totals for the current directory rows', () => {
  const fixture = TestBed.createComponent(LocationsList);
  fixture.detectChanges();

  const values = Array.from(
    fixture.nativeElement.querySelectorAll('.summary-value'),
    (element: Element) => element.textContent?.trim(),
  );
  expect(values).toEqual(['2', '2', '3']);
});

it('shows zero summary totals when a search has no matches', () => {
  const fixture = TestBed.createComponent(LocationsList);
  const page = fixture.componentInstance;
  fixture.detectChanges();
  getDirectory.mockReturnValueOnce(of([]));

  page.onSearch('missing');
  fixture.detectChanges();

  const values = Array.from(
    fixture.nativeElement.querySelectorAll('.summary-value'),
    (element: Element) => element.textContent?.trim(),
  );
  expect(values).toEqual(['0', '0', '0']);
});

it('does not show stale summary totals while a search is pending', () => {
  const fixture = TestBed.createComponent(LocationsList);
  fixture.detectChanges();
  getDirectory.mockReturnValueOnce(new Subject<LocationDirectoryRow[]>());

  fixture.componentInstance.onSearch('pending');
  fixture.detectChanges();

  expect(fixture.nativeElement.querySelector('.summary-values')).toBeNull();
});

it('does not show stale summary totals after a search fails', () => {
  const fixture = TestBed.createComponent(LocationsList);
  fixture.detectChanges();
  getDirectory.mockReturnValueOnce(throwError(() => new Error('offline')));

  fixture.componentInstance.onSearch('failed');
  fixture.detectChanges();

  expect(fixture.nativeElement.querySelector('.summary-values')).toBeNull();
});
```

Import `Subject` from `rxjs` in the test file. Leave the existing search, CRUD, and state tests intact.

- [ ] **Step 2: Run the focused test and confirm the new cases fail**

Run from `D:\Asset-Management\asset-management`:

```powershell
& .\node_modules\.bin\ng.cmd test --watch=false --include src/app/features/locations/pages/locations-list/locations-list.spec.ts
```

Expected: the four new summary tests fail because the component has no summary binding or summary markup yet; existing tests continue to execute.

- [ ] **Step 3: Derive the summary from the current rows**

Import `computed` from `@angular/core` in `locations-list.ts` and add:

```ts
readonly summary = computed(() => {
  if (this.loading() || this.error()) return null;

  const rows = this.rows();
  return {
    locationCount: rows.length,
    assetCount: rows.reduce((total, row) => total + row.assignedAssetsCount, 0),
    employeeCount: rows.reduce((total, row) => total + row.employeeCount, 0),
  };
});
```

The existing `loadDirectory()` updates `loading`, `error`, and `rows`; do not add another service call or change its CRUD/search behavior.

- [ ] **Step 4: Add the summary card and localized labels**

Wrap the existing directory section and a sibling `<aside class="location-summary">` in a `<div class="locations-content">`. Keep the directory section's current states and table unchanged inside its wrapper. Give the summary an `aria-labelledby` heading, then use `@if (summary(); as totals)` to render three definition-list metrics with `.summary-value` spans. When the signal is `null`, render the existing localized loading or error text instead of values. Use the existing `locations.loading` key and `error() | transloco`; do not add duplicate status strings.

Add these keys to both production dictionaries:

```json
// public/i18n/en.json, inside "locations"
"summaryTitle": "Location summary",
"summaryLocations": "Locations",
"summaryAssets": "Assigned assets",
"summaryPeople": "People"
```

```json
// public/i18n/ar.json, inside "locations"
"summaryTitle": "ملخص المواقع",
"summaryLocations": "عدد المواقع",
"summaryAssets": "الأصول المخصصة",
"summaryPeople": "الموظفون"
```

Also add the same English keys to the test loader as specified in Step 1.

- [ ] **Step 5: Apply the max-width and responsive layout**

Add a `.locations-content` grid with `max-width: 1280px`, width `calc(100% - (2 * var(--page-gutter)))`, centered horizontal margins, a two-thirds/one-third column ratio, and the existing spacing tokens. Change `.directory-panel` to fill its grid cell with no external margin. Style `.location-summary` using existing surface, border, radius, and spacing tokens. At `max-width: 900px`, switch `.locations-content` to one column. Keep `.table-scroll-wrapper` horizontal scrolling and the existing 700px page-header/row-action rules.

Add these rules to `locations-list.scss`, replacing only the existing
`.directory-panel` width and margin declarations and retaining its other
properties:

```scss
.locations-content {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(260px, 1fr);
  align-items: start;
  gap: var(--space-4);
  width: calc(100% - (2 * var(--page-gutter)));
  max-width: 1280px;
  margin: var(--space-4) auto var(--space-8);
}

.directory-panel {
  width: auto;
  margin: 0;
}

.location-summary {
  padding: var(--space-4);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
}

.location-summary h2 {
  margin: 0 0 var(--space-4);
  font-size: 18px;
}

.summary-values {
  display: grid;
  gap: var(--space-3);
  margin: 0;
}

.summary-values > div {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-3);
}

.summary-values dt {
  color: var(--text-secondary);
}

.summary-values dd {
  margin: 0;
  font-weight: 700;
}

.summary-state {
  margin: 0;
  color: var(--text-secondary);
}

@media (max-width: 900px) {
  .locations-content {
    grid-template-columns: minmax(0, 1fr);
  }
}
```

In the template, move the existing complete `<section class="directory-panel">...</section>` inside `.locations-content` without changing its contents. Add this sibling summary card after it:

```html
<aside class="location-summary" aria-labelledby="location-summary-title">
  <h2 id="location-summary-title">{{ 'locations.summaryTitle' | transloco }}</h2>
  @if (summary(); as totals) {
    <dl class="summary-values">
      <div>
        <dt>{{ 'locations.summaryLocations' | transloco }}</dt>
        <dd class="summary-value">{{ totals.locationCount }}</dd>
      </div>
      <div>
        <dt>{{ 'locations.summaryAssets' | transloco }}</dt>
        <dd class="summary-value">{{ totals.assetCount }}</dd>
      </div>
      <div>
        <dt>{{ 'locations.summaryPeople' | transloco }}</dt>
        <dd class="summary-value">{{ totals.employeeCount }}</dd>
      </div>
    </dl>
  } @else if (loading()) {
    <p class="summary-state" aria-live="polite">{{ 'locations.loading' | transloco }}</p>
  } @else {
    <p class="summary-state" role="alert">{{ error() | transloco }}</p>
  }
</aside>
```

Place the wrapper around the directory section and aside, before the existing dialogs, so the dialogs remain direct children of `<main>`.

- [ ] **Step 6: Run focused tests and build**

Run:

```powershell
& .\node_modules\.bin\ng.cmd test --watch=false --include src/app/features/locations/pages/locations-list/locations-list.spec.ts
& .\node_modules\.bin\ng.cmd build
```

Expected: all LocationsList tests pass, the Angular build succeeds, and there are no new dependency changes.

- [ ] **Step 7: Commit the implementation**

Stage only the six files listed in Task 1 and commit:

```powershell
git add -- asset-management/src/app/features/locations/pages/locations-list/locations-list.spec.ts asset-management/src/app/features/locations/pages/locations-list/locations-list.ts asset-management/src/app/features/locations/pages/locations-list/locations-list.html asset-management/src/app/features/locations/pages/locations-list/locations-list.scss asset-management/public/i18n/en.json asset-management/public/i18n/ar.json
git commit -m "feat: add locations summary beside directory" -m "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
```

## Self-Review

- Spec coverage: the wrapper and summary satisfy the centered max-width and two-column layout; the same-row aggregation and search tests cover current-result totals and zero-match totals; the pending/error checks prevent stale values; the responsive breakpoint preserves table scrolling; English/Arabic labels and inherited text direction cover localization; existing CRUD and state tests protect unchanged behavior.
- Placeholder scan: no TBD, TODO, or incomplete requirements remain.
- Type consistency: the computed summary shape matches the three template metrics and test order; `Subject<LocationDirectoryRow[]>` matches the mocked directory observable.
