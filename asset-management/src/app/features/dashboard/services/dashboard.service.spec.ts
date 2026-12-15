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
        manufacturer: 'Dell', serialNumber: 'SN-1', status: 'lost', condition: 'good',
        criticality: 'high', location: 'Cairo', department: 'IT',
        purchaseDate: '2025-01-01', warrantyExpiry: '2028-01-01',
        createdAt: '2025-01-01', updatedAt: '2025-01-01',
      },
      {
        id: 'maintenance-1', assetTag: 'AST-2', name: 'Maintenance Monitor', category: 'Monitor',
        manufacturer: 'HP', serialNumber: 'SN-2', status: 'maintenance', condition: 'good',
        criticality: 'low', location: 'Cairo', department: 'Operations',
        purchaseDate: '2025-01-01', warrantyExpiry: '2028-01-01',
        createdAt: '2025-01-01', updatedAt: '2025-01-01',
      },
      {
        id: 'damaged-1', assetTag: 'AST-3', name: 'Damaged Keyboard', category: 'Keyboard',
        manufacturer: 'Logitech', serialNumber: 'SN-3', status: 'assigned', condition: 'damaged',
        criticality: 'medium', location: 'Cairo', department: 'IT',
        purchaseDate: '2025-01-01', warrantyExpiry: '2028-01-01',
        createdAt: '2025-01-01', updatedAt: '2025-01-01',
      },
      {
        id: 'warranty-1', assetTag: 'AST-4', name: 'Warranty Laptop', category: 'Laptop',
        manufacturer: 'Lenovo', serialNumber: 'SN-4', status: 'assigned', condition: 'good',
        criticality: 'high', location: 'Cairo', department: 'IT',
        purchaseDate: '2025-01-01', warrantyExpiry: '2028-01-15',
        createdAt: '2025-01-01', updatedAt: '2025-01-01',
      },
      {
        id: 'available-1', assetTag: 'AST-5', name: 'Available Monitor', category: 'Monitor',
        manufacturer: 'Acer', serialNumber: 'SN-5', status: 'available', condition: 'good',
        criticality: 'low', location: 'Cairo', department: 'Operations',
        purchaseDate: '2025-01-01', warrantyExpiry: '2028-01-01',
        createdAt: '2025-01-01', updatedAt: '2025-01-01',
      },
      {
        id: 'combined-1', assetTag: 'AST-6', name: 'Combined Warranty Monitor', category: 'Monitor',
        manufacturer: 'Acer', serialNumber: 'SN-6', status: 'available', condition: 'good',
        criticality: 'low', location: 'Cairo', department: 'Operations',
        purchaseDate: '2025-01-01', warrantyExpiry: '2027-01-15',
        createdAt: '2025-01-01', updatedAt: '2025-01-01',
      },
    ];

    const source = {
      getAssets: () => of({ items: assets, total: 6, page: 1, pageSize: 1000 }),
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
        total: 6, inUse: 2, available: 2, maintenance: 1, outOfService: 1,
      });
      expect(view.utilization).toEqual({ inUse: 2, total: 6, percentage: 33 });
      expect(view.attention.map((item) => item.reason)).toEqual([
        'lost', 'maintenance', 'damaged', 'warranty', 'unassigned',
      ]);
      const combinedAttention = view.attention.filter((item) => item.assetId === 'combined-1');
      expect(combinedAttention).toHaveLength(1);
      expect(combinedAttention[0].reason).toBe('warranty');
      expect(view.distribution.locations[0].label).toBe('Cairo');
    });
  });
});
