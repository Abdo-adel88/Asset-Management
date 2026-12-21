import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTransloco, Translation, TranslocoLoader } from '@jsverse/transloco';
import { of } from 'rxjs';
import { Asset } from '../../../assets/models/asset.model';
import { LocaleService } from '../../../../core/locale.service';
import { DashboardView } from '../../../dashboard/models/dashboard.model';
import { DashboardService } from '../../../dashboard/services/dashboard.service';
import { Reports } from './reports';

class ReportsTestTranslocoLoader implements TranslocoLoader {
  getTranslation(): ReturnType<TranslocoLoader['getTranslation']> {
    return of({});
  }
}

const assets: Asset[] = [
  {
    id: 'asset-1',
    assetTag: 'AST-1',
    name: 'Dell Laptop',
    category: 'Laptop',
    manufacturer: 'Dell',
    serialNumber: 'SN-1',
    status: 'assigned',
    condition: 'good',
    criticality: 'high',
    assignedTo: { id: 'emp-1', name: 'Ahmed Hassan' },
    locationId: 'loc-cairo',
    department: 'IT',
    purchaseDate: '2025-01-01',
    createdAt: '2025-01-01',
    updatedAt: '2025-01-01',
  },
  {
    id: 'asset-2',
    assetTag: 'AST-2',
    name: 'HP Monitor',
    category: 'Monitor',
    manufacturer: 'HP',
    serialNumber: 'SN-2',
    status: 'available',
    condition: 'new',
    criticality: 'medium',
    locationId: 'loc-cairo',
    department: 'IT',
    purchaseDate: '2025-02-01',
    createdAt: '2025-02-01',
    updatedAt: '2025-02-01',
  },
  {
    id: 'asset-3',
    assetTag: 'AST-3',
    name: 'Cisco Switch',
    category: 'Network Device',
    manufacturer: 'Cisco',
    serialNumber: 'SN-3',
    status: 'maintenance',
    condition: 'fair',
    criticality: 'low',
    locationId: 'loc-alexandria',
    department: 'Operations',
    purchaseDate: '2025-03-01',
    createdAt: '2025-03-01',
    updatedAt: '2025-03-01',
  },
];

const dashboard: DashboardView = {
  assets,
  overview: { total: 3, inUse: 1, available: 1, maintenance: 1, outOfService: 0 },
  attention: [],
  utilization: { inUse: 1, total: 3, percentage: 33 },
  distribution: {
    locations: [
      { label: 'Cairo', count: 2, share: 67, filterValue: 'loc-cairo' },
      { label: 'Alexandria', count: 1, share: 33, filterValue: 'loc-alexandria' },
    ],
    categories: [
      { label: 'Laptop', count: 1, share: 33, filterValue: 'Laptop' },
      { label: 'Monitor', count: 1, share: 33, filterValue: 'Monitor' },
      { label: 'Network Device', count: 1, share: 33, filterValue: 'Network Device' },
    ],
    departments: [
      { label: 'IT', count: 2, share: 67, filterValue: 'IT' },
      { label: 'Operations', count: 1, share: 33, filterValue: 'Operations' },
    ],
  },
};

function createReports(view: DashboardView | null = dashboard) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: DashboardService, useValue: { getDashboard: () => of(view) } },
      { provide: LocaleService, useValue: { locale: signal<'en' | 'ar'>('en') } },
      provideTransloco({
        config: {
          availableLangs: ['en'],
          defaultLang: 'en',
          fallbackLang: 'en',
          reRenderOnLangChange: true,
          prodMode: true,
        },
        loader: ReportsTestTranslocoLoader,
      }),
    ],
  });
  return TestBed.createComponent(Reports).componentInstance;
}

describe('Reports', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('combines search and filters and recomputes summaries from matching assets', () => {
    const reports = createReports();
    reports.setSearch(' dell ');
    reports.setStatus('assigned');
    reports.setCategory('Laptop');
    reports.setLocation('loc-cairo');

    expect(reports.filteredAssets().map((asset) => asset.id)).toEqual(['asset-1']);
    expect(reports.summary()).toEqual({
      total: 1,
      assigned: 1,
      available: 0,
      maintenance: 0,
      outOfService: 0,
    });
    expect(reports.distribution('category')).toEqual([
      { label: 'Laptop', filterValue: 'Laptop', count: 1, share: 100 },
    ]);
  });

  it('shows the empty state when the inventory has no assets', () => {
    expect(createReports({ ...dashboard, assets: [] }).isEmpty()).toBe(true);
  });

  it('shows no-results separately when filters remove all assets', () => {
    const reports = createReports();
    reports.setSearch('no matching asset');
    expect(reports.isEmpty()).toBe(false);
    expect(reports.hasNoResults()).toBe(true);
  });

  it('links report rows and breakdown filters to their target assets fields', () => {
    const reports = createReports();

    expect(reports.assetLink(assets[0])).toBe('/assets/asset-1');
    reports.selectBreakdown('category', 'Monitor');
    expect(reports.category()).toBe('Monitor');
  });
});
