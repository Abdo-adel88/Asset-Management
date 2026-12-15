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
        purchaseDate: '2025-01-01', warrantyExpiry: '2027-01-15',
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
      expect(view.attention.map((item) => item.reason)).toContain('warranty');
      expect(view.attention.map((item) => item.reason)).not.toContain('unassigned');
      expect(view.distribution.locations[0].label).toBe('Cairo');
    });
  });
});
