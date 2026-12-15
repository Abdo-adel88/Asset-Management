# Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an asset-derived Dashboard route that provides operational overview, attention items, utilization, and distribution without inventing unsupported maintenance or activity data.

**Architecture:** The Dashboard will be a lazy-loaded standalone feature. A focused service will request all mock assets from `ASSET_DATA_SOURCE`, derive typed view models, and expose loading/error handling through the component. Existing Assets filters and the existing asset create dialog will receive route parameters from Dashboard links.

**Tech Stack:** Angular 22 standalone components, Angular Router, RxJS 7.8, TypeScript 6, PrimeNG 22, Transloco, SCSS/CSS variables.

## Global Constraints

- Preserve the existing Assets feature and mock data source.
- Use standalone components and lazy-loaded feature routes.
- Use no Tailwind or additional UI framework.
- Use no invented backend, maintenance, activity, or people contracts.
- Use the existing design tokens and RTL/LTR/locale services.
- Every dashboard metric must be derived from actual mock asset fields.
- The Dashboard must have loading, retryable error, and empty states.
- The Assets route remains the source for Add Asset, while Dashboard only links to it.

---

### Task 1: Add Dashboard Types and Failing Service Tests

**Files:**
- Create: `D:\Asset-Management\asset-management\src\app\features\dashboard\models\dashboard.model.ts`
- Create: `D:\Asset-Management\asset-management\src\app\features\dashboard\services\dashboard.service.spec.ts`
- Test: `D:\Asset-Management\asset-management\src\app\features\dashboard\services\dashboard.service.spec.ts`

**Interfaces:**
- Consumes: `Asset`, `AssetDataSource`, `ASSET_DATA_SOURCE`
- Produces:
  - `DashboardView`
  - `DashboardOverview`
  - `DashboardAttentionItem`
  - `DashboardUtilization`
  - `DashboardDistribution`
  - `DashboardService.getDashboard(referenceDate?: Date): Observable<DashboardView>`

- [ ] **Step 1: Create the Dashboard model**

```ts
import { Asset } from '../../assets/models/asset.model';

export type DashboardAttentionSeverity = 'danger' | 'warning' | 'info';
export type DashboardAttentionReason = 'lost' | 'maintenance' | 'damaged' | 'warranty' | 'unassigned';

export interface DashboardOverview {
  total: number;
  inUse: number;
  available: number;
  maintenance: number;
  outOfService: number;
}

export interface DashboardAttentionItem {
  id: string;
  assetId: string;
  assetTag: string;
  assetName: string;
  reason: DashboardAttentionReason;
  severity: DashboardAttentionSeverity;
  context: string;
}

export interface DashboardUtilization {
  inUse: number;
  total: number;
  percentage: number;
}

export interface DashboardDistributionItem {
  label: string;
  count: number;
  share: number;
  filterValue: string;
}

export interface DashboardDistribution {
  locations: DashboardDistributionItem[];
  categories: DashboardDistributionItem[];
  departments: DashboardDistributionItem[];
}

export interface DashboardView {
  overview: DashboardOverview;
  attention: DashboardAttentionItem[];
  utilization: DashboardUtilization;
  distribution: DashboardDistribution;
  assets: Asset[];
}
```

- [ ] **Step 2: Write failing tests for calculations**

```ts
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Asset } from '../../assets/models/asset.model';
import { ASSET_DATA_SOURCE, AssetDataSource } from '../../assets/services/asset-data-source';
import { DashboardService } from './dashboard.service';

describe('DashboardService', () => {
  it('derives overview, utilization, distributions, and attention from assets', () => {
    const assets: Asset[] = [
      {
        id: 'lost-1', assetTag: 'AST-1', name: 'Lost Laptop', category: 'Laptop',
        manufacturer: 'Dell', serialNumber: 'SN-1', status: 'lost', condition: 'damaged',
        criticality: 'high', location: 'Cairo', department: 'IT',
        purchaseDate: '2025-01-01', warrantyExpiry: '2027-01-01',
        createdAt: '2025-01-01', updatedAt: '2025-01-01',
      },
      {
        id: 'available-1', assetTag: 'AST-2', name: 'Available Monitor', category: 'Monitor',
        manufacturer: 'HP', serialNumber: 'SN-2', status: 'available', condition: 'good',
        criticality: 'low', location: 'Cairo', department: 'Operations',
        purchaseDate: '2025-01-01', warrantyExpiry: '2027-01-01',
        createdAt: '2025-01-01', updatedAt: '2025-01-01',
      },
    ];

    const source = {
      getAssets: () => of({ items: assets, total: 2, page: 1, pageSize: 1000 }),
    } as Partial<AssetDataSource>;

    TestBed.configureTestingModule({
      providers: [
        DashboardService,
        { provide: ASSET_DATA_SOURCE, useValue: source },
      ],
    });

    const service = TestBed.inject(DashboardService);
    service.getDashboard(new Date('2026-12-15T00:00:00Z')).subscribe((view) => {
      expect(view.overview).toEqual({
        total: 2, inUse: 0, available: 1, maintenance: 0, outOfService: 1,
      });
      expect(view.utilization).toEqual({ inUse: 0, total: 2, percentage: 0 });
      expect(view.attention.map((item) => item.reason)).toContain('lost');
      expect(view.attention.map((item) => item.reason)).toContain('unassigned');
      expect(view.distribution.locations[0].label).toBe('Cairo');
    });
  });
});
```

- [ ] **Step 3: Run the test and verify it fails**

Run: `cd D:\Asset-Management\asset-management ; pnpm ng test --watch=false --include="src/app/features/dashboard/services/dashboard.service.spec.ts"`

Expected: FAIL because `DashboardService` and `DashboardView` do not exist.

- [ ] **Step 4: Implement the minimal Dashboard service**

Create `D:\Asset-Management\asset-management\src\app\features\dashboard\services\dashboard.service.ts`.

```ts
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { Asset } from '../../assets/models/asset.model';
import { ASSET_DATA_SOURCE } from '../../assets/services/asset-data-source';
import {
  DashboardAttentionItem,
  DashboardDistributionItem,
  DashboardView,
} from '../models/dashboard.model';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly dataSource = inject(ASSET_DATA_SOURCE);

  getDashboard(referenceDate = new Date()): Observable<DashboardView> {
    return this.dataSource
      .getAssets({
        search: '',
        filters: {
          categories: [], statuses: [], criticalities: [],
          locations: [], departments: [], conditions: [],
        },
        sortField: 'createdAt',
        sortOrder: 'desc',
        page: 1,
        pageSize: 1000,
      })
      .pipe(map((page) => this.buildView(page.items, referenceDate)));
  }

  private buildView(assets: Asset[], referenceDate: Date): DashboardView {
    const total = assets.length;
    const inUse = assets.filter((asset) => asset.status === 'assigned').length;
    const attention = this.buildAttention(assets, referenceDate);

    return {
      assets,
      overview: {
        total,
        inUse,
        available: assets.filter((asset) => asset.status === 'available').length,
        maintenance: assets.filter((asset) => asset.status === 'maintenance').length,
        outOfService: assets.filter((asset) => asset.status === 'lost' || asset.status === 'retired').length,
      },
      attention,
      utilization: {
        inUse,
        total,
        percentage: total === 0 ? 0 : Math.round((inUse / total) * 100),
      },
      distribution: {
        locations: this.buildDistribution(assets, 'location', total),
        categories: this.buildDistribution(assets, 'category', total),
        departments: this.buildDistribution(assets, 'department', total),
      },
    };
  }

  private buildAttention(assets: Asset[], referenceDate: Date): DashboardAttentionItem[] {
    const warrantyLimit = new Date(referenceDate);
    warrantyLimit.setDate(warrantyLimit.getDate() + 90);

    return assets
      .map((asset) => {
        if (asset.status === 'lost') {
          return this.attention(asset, 'lost', 'danger', 'Marked as lost');
        }
        if (asset.status === 'maintenance') {
          return this.attention(asset, 'maintenance', 'warning', 'Currently under maintenance');
        }
        if (asset.condition === 'damaged') {
          return this.attention(asset, 'damaged', 'danger', 'Condition marked as damaged');
        }
        if (asset.warrantyExpiry) {
          const expiry = new Date(`${asset.warrantyExpiry}T00:00:00`);
          if (expiry >= referenceDate && expiry <= warrantyLimit) {
            const days = Math.ceil((expiry.getTime() - referenceDate.getTime()) / 86_400_000);
            return this.attention(asset, 'warranty', 'warning', `Warranty expires in ${days} days`);
          }
        }
        if (asset.status === 'available' && !asset.assignedTo) {
          return this.attention(asset, 'unassigned', 'info', 'Available and unassigned');
        }
        return null;
      })
      .filter((item): item is DashboardAttentionItem => item !== null)
      .sort((a, b) => {
        const rank = { lost: 1, maintenance: 2, damaged: 3, warranty: 4, unassigned: 5 };
        return rank[a.reason] - rank[b.reason];
      });
  }

  private attention(
    asset: Asset,
    reason: DashboardAttentionItem['reason'],
    severity: DashboardAttentionItem['severity'],
    context: string,
  ): DashboardAttentionItem {
    return {
      id: `${asset.id}-${reason}`,
      assetId: asset.id,
      assetTag: asset.assetTag,
      assetName: asset.name,
      reason,
      severity,
      context,
    };
  }

  private buildDistribution(
    assets: Asset[],
    field: 'location' | 'category' | 'department',
    total: number,
  ): DashboardDistributionItem[] {
    const counts = new Map<string, number>();
    for (const asset of assets) {
      const label = asset[field]?.trim();
      if (!label) continue;
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }

    return [...counts.entries()]
      .map(([label, count]) => ({
        label,
        count,
        share: total === 0 ? 0 : Math.round((count / total) * 100),
        filterValue: label,
      }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  }
}
```

- [ ] **Step 5: Run the test and verify it passes**

Run: `cd D:\Asset-Management\asset-management ; pnpm ng test --watch=false --include="src/app/features/dashboard/services/dashboard.service.spec.ts"`

Expected: PASS with 1 DashboardService test.

---

### Task 2: Add Dashboard Route and Component

**Files:**
- Create: `D:\Asset-Management\asset-management\src\app\features\dashboard\dashboard.routes.ts`
- Create: `D:\Asset-Management\asset-management\src\app\features\dashboard\pages\dashboard\dashboard.ts`
- Create: `D:\Asset-Management\asset-management\src\app\features\dashboard\pages\dashboard\dashboard.html`
- Create: `D:\Asset-Management\asset-management\src\app\features\dashboard\pages\dashboard\dashboard.scss`
- Modify: `D:\Asset-Management\asset-management\src\app\app.routes.ts`
- Modify: `D:\Asset-Management\asset-management\src\app\app.ts`

**Interfaces:**
- Consumes: `DashboardService`, `Router`, `TranslocoPipe`
- Produces: standalone `Dashboard` component and lazy `/dashboard` route

- [ ] **Step 1: Add route constants**

Create `dashboard.routes.ts`:

```ts
import { Routes } from '@angular/router';

export const DASHBOARD_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/dashboard/dashboard').then((module) => module.Dashboard),
  },
];
```

- [ ] **Step 2: Add the route in the application**

Modify `app.routes.ts`:

```ts
{
  path: 'dashboard',
  loadChildren: () =>
    import('./features/dashboard/dashboard.routes').then((module) => module.DASHBOARD_ROUTES),
},
```

Place it after the assets route and before `**`.

- [ ] **Step 3: Replace the Dashboard placeholder navigation**

In `app.ts`, replace:

```html
<a href="#"
  ><i class="pi pi-chart-bar"></i><span>{{ 'shell.dashboard' | transloco }}</span></a
>
```

with:

```html
<a
  routerLink="/dashboard"
  routerLinkActive="active"
  [routerLinkActiveOptions]="{ exact: true }"
  (click)="closeMobileNav()"
>
  <i class="pi pi-chart-bar"></i><span>{{ 'shell.dashboard' | transloco }}</span>
</a>
```

- [ ] **Step 4: Implement the component**

```ts
import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { TranslocoPipe } from '@jsverse/transloco';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DashboardService } from '../../../services/dashboard.service';
import { DashboardView } from '../../../models/dashboard.model';

@Component({
  standalone: true,
  imports: [CommonModule, RouterLink, ButtonModule, TranslocoPipe],
  selector: 'app-dashboard',
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard {
  private readonly dashboardService = inject(DashboardService);
  private readonly destroyRef = inject(DestroyRef);

  readonly view = signal<DashboardView | null>(null);
  readonly loading = signal(true);
  readonly error = signal(false);

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(false);
    this.dashboardService
      .getDashboard()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (view) => {
          this.view.set(view);
          this.loading.set(false);
        },
        error: () => {
          this.error.set(true);
          this.loading.set(false);
        },
      });
  }
}
```

- [ ] **Step 5: Add the page template**

Render:

- a page header with title `dashboard.title`, description `dashboard.description`, and Add Asset button.
- five overview cards.
- Needs Attention list or empty state.
- utilization panel.
- three distribution panels.

Metric links use:

```html
<a [routerLink]="['/assets']" [queryParams]="{ status: 'assigned' }">
```

Use `status=lost,retired` for Out of Service, `status=available`, `status=maintenance`, and no status query for Total.

Distribution links use the matching query parameter:

```html
[queryParams]="{ location: item.filterValue }"
[queryParams]="{ category: item.filterValue }"
[queryParams]="{ department: item.filterValue }"
```

Add Asset uses `/assets?add=true`.

- [ ] **Step 6: Add responsive SCSS**

Style the page using existing CSS variables. Use 5-column overview grid at desktop, 2-column tablet, and 1-column mobile. Keep 56px compact operational surfaces, 8px radii, and no decorative elevation.

---

### Task 3: Integrate Assets Route Parameters

**Files:**
- Modify: `D:\Asset-Management\asset-management\src\app\features\assets\pages\assets-list\assets-list.ts`
- Modify: `D:\Asset-Management\asset-management\src\app\features\assets\pages\assets-list\assets-list.html`

**Interfaces:**
- Consumes: `ActivatedRoute`
- Produces: status/category/location/department query state and `add=true` create-dialog behavior

- [ ] **Step 1: Inject `ActivatedRoute` and apply supported query parameters**

In `AssetsList`, add:

```ts
private readonly route = inject(ActivatedRoute);
```

In `constructor`, after option setup and before `loadSummary()`:

```ts
this.route.queryParamMap.subscribe((params) => {
  const statuses = params.getAll('status');
  const categories = params.getAll('category');
  const locations = params.getAll('location');
  const departments = params.getAll('department');

  this.filters.update((value) => ({
    ...value,
    statuses: statuses.flatMap((value) =>
      value.split(',').filter((status): status is AssetStatus =>
        this.statusValues.includes(status as AssetStatus),
      ),
    ),
    categories,
    locations,
    departments,
  }));

  if (params.get('add') === 'true') {
    this.dialogAsset.set(null);
    this.dialogVisible.set(true);
  }

  this.page.set(1);
  this.loadAssets();
});
```

Remove the existing direct `this.loadAssets();` call in `constructor` to avoid duplicate initial loading.

- [ ] **Step 2: Remove unsupported or stale query filters with explicit UI values**

The existing `clearFilters()` already clears the in-memory filters and search. If the URL still contains old query parameters, add navigation state clearing:

```ts
private readonly router = inject(Router);
```

In `clearFilters()`:

```ts
this.router.navigate([], {
  relativeTo: this.route,
  queryParams: {},
});
```

Retain existing search/filter loading behavior.

- [ ] **Step 3: Verify a route parameter test manually**

Run:

```powershell
cd D:\Asset-Management\asset-management
pnpm start
```

Open `http://localhost:4200/assets?status=assigned` and verify only assigned assets remain. Open `http://localhost:4200/assets?status=lost,retired` and verify both states remain. Open `http://localhost:4200/assets?add=true` and verify the create dialog opens.

---

### Task 4: Add English and Arabic Dashboard Translations

**Files:**
- Modify: `D:\Asset-Management\asset-management\public\i18n\en.json`
- Modify: `D:\Asset-Management\asset-management\public\i18n\ar.json`

**Interfaces:**
- Produces: `dashboard.*` keys used by the Dashboard component

- [ ] **Step 1: Add English translations**

Add:

```json
"dashboard": {
  "title": "Dashboard",
  "description": "Operational overview and assets that need attention.",
  "addAsset": "Add Asset",
  "total": "Total Assets",
  "inUse": "In Use",
  "available": "Available",
  "maintenance": "Under Maintenance",
  "outOfService": "Out of Service",
  "attentionTitle": "Needs Attention",
  "attentionEmpty": "No assets need attention.",
  "utilizationTitle": "Asset Utilization",
  "utilizationDescription": "Assigned assets divided by total assets.",
  "distributionTitle": "Asset Distribution",
  "locations": "By Location",
  "categories": "By Category",
  "departments": "By Department",
  "loading": "Loading dashboard...",
  "loadError": "Unable to load dashboard data.",
  "retry": "Retry",
  "empty": "No assets available.",
  "viewAsset": "View asset"
}
```

- [ ] **Step 2: Add Arabic translations**

Add equivalent Arabic text for every English key. Do not leave English placeholders.

- [ ] **Step 3: Verify language switch**

Switch language at runtime and verify:

- page title and descriptions translate;
- distribution labels translate;
- status and attention text remains semantic and readable;
- RTL alignment changes correctly.

---

### Task 5: Build and Verify the Dashboard

**Files:**
- Modify only where build or test diagnostics identify real regressions.

- [ ] **Step 1: Run the focused Dashboard test**

Run: `cd D:\Asset-Management\asset-management ; pnpm ng test --watch=false --include="src/app/features/dashboard/**/*.spec.ts"`

Expected: Dashboard service tests pass.

- [ ] **Step 2: Run the production build**

Run: `cd D:\Asset-Management\asset-management ; pnpm build`

Expected: Angular build succeeds with no template or TypeScript errors.

- [ ] **Step 3: Start the app and verify routes**

Run: `cd D:\Asset-Management\asset-management ; pnpm start`

Verify:

- `http://localhost:4200/dashboard`
- sidebar Dashboard navigation
- five overview cards
- attention list
- utilization percentage
- distribution panels
- Add Asset opens the existing dialog
- no unsupported People, Locations, Maintenance, Activity, or Reports links are added

- [ ] **Step 4: Verify RTL and responsive behavior**

Switch to Arabic and verify no clipped labels or broken dashboard grids. Test desktop, tablet, and mobile widths.

- [ ] **Step 5: Review final diff and report verification**

Without resetting or reverting unrelated changes:

```powershell
cd D:\Asset-Management
git diff --stat
git diff -- asset-management/src/app asset-management/public/i18n
```

Expected: only Dashboard and directly related Assets/navigation files changed, plus translations and the approved plan/spec.
