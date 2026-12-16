import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of } from 'rxjs';
import { Asset, AssetQuery } from '../../assets/models/asset.model';
import { ASSET_DATA_SOURCE, AssetDataSource } from '../../assets/services/asset-data-source';
import { LocationsService } from '../../locations/services/locations.service';
import { DashboardService } from './dashboard.service';

describe('DashboardService', () => {
  it('derives overview, utilization, distributions, and attention from assets', async () => {
    const assets = [
      {
        id: 'lost-1', assetTag: 'AST-1', name: 'Lost Laptop', category: 'Laptop',
        manufacturer: 'Dell', serialNumber: 'SN-1', status: 'lost', condition: 'good',
        criticality: 'high', locationId: 'loc-cairo', department: 'IT',
        purchaseDate: '2025-01-01', warrantyExpiry: '2028-01-01',
        createdAt: '2025-01-01', updatedAt: '2025-01-01',
      },
      {
        id: 'maintenance-1', assetTag: 'AST-2', name: 'Maintenance Monitor', category: 'Monitor',
        manufacturer: 'HP', serialNumber: 'SN-2', status: 'maintenance', condition: 'good',
        criticality: 'low', locationId: 'loc-cairo', department: 'Operations',
        purchaseDate: '2025-01-01', warrantyExpiry: '2028-01-01',
        createdAt: '2025-01-01', updatedAt: '2025-01-01',
      },
      {
        id: 'damaged-1', assetTag: 'AST-3', name: 'Damaged Keyboard', category: 'Keyboard',
        manufacturer: 'Logitech', serialNumber: 'SN-3', status: 'assigned', condition: 'damaged',
        criticality: 'medium', locationId: 'loc-cairo', department: 'IT',
        purchaseDate: '2025-01-01', warrantyExpiry: '2028-01-01',
        createdAt: '2025-01-01', updatedAt: '2025-01-01',
      },
      {
        id: 'warranty-1', assetTag: 'AST-4', name: 'Warranty Laptop', category: 'Laptop',
        manufacturer: 'Lenovo', serialNumber: 'SN-4', status: 'assigned', condition: 'good',
        criticality: 'high', locationId: 'loc-cairo', department: 'IT',
        purchaseDate: '2025-01-01', warrantyExpiry: '2028-01-15',
        createdAt: '2025-01-01', updatedAt: '2025-01-01',
      },
      {
        id: 'available-1', assetTag: 'AST-5', name: 'Available Monitor', category: 'Monitor',
        manufacturer: 'Acer', serialNumber: 'SN-5', status: 'available', condition: 'good',
        criticality: 'low', locationId: 'loc-cairo', department: 'Operations',
        purchaseDate: '2025-01-01', warrantyExpiry: '2028-01-01',
        createdAt: '2025-01-01', updatedAt: '2025-01-01',
      },
      {
        id: 'combined-1', assetTag: 'AST-6', name: 'Combined Warranty Monitor', category: 'Monitor',
        manufacturer: 'Acer', serialNumber: 'SN-6', status: 'available', condition: 'good',
        criticality: 'low', locationId: 'loc-cairo', department: 'Operations',
        purchaseDate: '2025-01-01', warrantyExpiry: '2027-01-15',
        createdAt: '2025-01-01', updatedAt: '2025-01-01',
      },
      {
        id: 'warranty-same-day', assetTag: 'AST-7', name: 'Same-Day Warranty Laptop',
        category: 'Laptop', manufacturer: 'Dell', serialNumber: 'SN-7', status: 'assigned',
        condition: 'good', criticality: 'medium', locationId: 'loc-cairo', department: 'IT',
        purchaseDate: '2025-01-01', warrantyExpiry: '2026-12-15',
        createdAt: '2025-01-01', updatedAt: '2025-01-01',
      },
      {
        id: 'warranty-90-days', assetTag: 'AST-8', name: 'Ninety-Day Warranty Laptop',
        category: 'Laptop', manufacturer: 'Dell', serialNumber: 'SN-8', status: 'assigned',
        condition: 'good', criticality: 'medium', locationId: 'loc-cairo', department: 'IT',
        purchaseDate: '2025-01-01', warrantyExpiry: '2027-03-15',
        createdAt: '2025-01-01', updatedAt: '2025-01-01',
      },
      {
        id: 'warranty-91-days', assetTag: 'AST-9', name: 'Ninety-One-Day Warranty Laptop',
        category: 'Laptop', manufacturer: 'Dell', serialNumber: 'SN-9', status: 'assigned',
        condition: 'good', criticality: 'medium', locationId: 'loc-cairo', department: 'IT',
        purchaseDate: '2025-01-01', warrantyExpiry: '2027-03-16',
        createdAt: '2025-01-01', updatedAt: '2025-01-01',
      },
    ];

    const source = {
      getAssets: () => of({ items: assets, total: 9, page: 1, pageSize: 1000 }),
    } as Partial<AssetDataSource>;

    TestBed.configureTestingModule({
      providers: [
        DashboardService,
        { provide: ASSET_DATA_SOURCE, useValue: source },
        {
          provide: LocationsService,
          useValue: { getLocations: () => of([{ id: 'loc-cairo', name: 'Cairo' }]) },
        },
      ],
    });

    const service = TestBed.inject(DashboardService);
    const view = await firstValueFrom(service.getDashboard(new Date(2026, 11, 15, 0, 0, 0, 0)));
      expect(view.overview).toEqual({
        total: 9, inUse: 5, available: 2, maintenance: 1, outOfService: 1,
      });
      expect(view.utilization).toEqual({ inUse: 5, total: 9, percentage: 56 });
      expect(view.attention.map((item) => item.reason)).toEqual([
        'lost', 'maintenance', 'damaged', 'warranty', 'warranty', 'warranty', 'unassigned',
      ]);
      const combinedAttention = view.attention.filter((item) => item.assetId === 'combined-1');
      expect(combinedAttention).toHaveLength(1);
      expect(combinedAttention[0].reason).toBe('warranty');
      const sameDayWarranty = view.attention.find((item) => item.assetId === 'warranty-same-day');
      expect(sameDayWarranty).toMatchObject({
        reason: 'warranty',
        contextKey: 'dashboard.attentionWarranty',
        contextParams: { days: 0 },
      });
      expect(view.attention.find((item) => item.assetId === 'warranty-90-days')).toMatchObject({
        reason: 'warranty',
        contextParams: { days: 90 },
      });
      expect(view.attention.some((item) => item.assetId === 'warranty-91-days')).toBe(false);
      expect(view.attention.map((item) => item.contextKey)).toEqual([
        'dashboard.attentionLost',
        'dashboard.attentionMaintenance',
        'dashboard.attentionDamaged',
        'dashboard.attentionWarranty',
        'dashboard.attentionWarranty',
        'dashboard.attentionWarranty',
        'dashboard.attentionUnassigned',
      ]);
      expect(view.distribution.locations).toEqual([
        expect.objectContaining({ label: 'Cairo', filterValue: 'loc-cairo' }),
      ]);
  });

  it('includes second-page assets in dashboard totals and location distribution', async () => {
    const firstPage = Array.from({ length: 1000 }, (_, index) =>
      makeAsset(`asset-${index}`, 'loc-cairo'),
    );
    const secondPage = [makeAsset('asset-second-page', 'loc-alexandria')];
    const source = {
      getAssets: vi.fn((query: AssetQuery) => of({
        items: query.page === 1 ? firstPage : secondPage,
        total: 1001,
        page: query.page,
        pageSize: 1000,
      })),
    } as Partial<AssetDataSource>;

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        DashboardService,
        { provide: ASSET_DATA_SOURCE, useValue: source },
        {
          provide: LocationsService,
          useValue: { getLocations: () => of([
            { id: 'loc-cairo', name: 'Cairo' },
            { id: 'loc-alexandria', name: 'Alexandria' },
          ]) },
        },
      ],
    });

    const view = await firstValueFrom(TestBed.inject(DashboardService).getDashboard());

    expect(view.overview.total).toBe(1001);
    expect(view.assets).toHaveLength(1001);
    expect(view.distribution.locations).toEqual([
      { label: 'Cairo', count: 1000, share: 100, filterValue: 'loc-cairo' },
      { label: 'Alexandria', count: 1, share: 0, filterValue: 'loc-alexandria' },
    ]);
    expect(source.getAssets).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ page: 2, pageSize: 1000, sortOrder: 'desc' }),
    );
  });
});

function makeAsset(id: string, locationId: string): Asset {
  return {
    id,
    assetTag: id,
    name: id,
    category: 'Laptop',
    manufacturer: 'Test',
    serialNumber: id,
    status: 'available',
    condition: 'good',
    criticality: 'low',
    locationId,
    purchaseDate: '2025-01-01',
    createdAt: '2025-01-01',
    updatedAt: '2025-01-01',
  };
}
