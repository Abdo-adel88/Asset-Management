import { Injectable, inject } from '@angular/core';
import { Observable, delay, of, throwError } from 'rxjs';
import { ActivityLogService } from '../../../core/activity-log.service';
import { Asset, AssetPage, AssetQuery, AssetSummary } from '../models/asset.model';
import { AssetDataSource } from './asset-data-source';

@Injectable({ providedIn: 'root' })
export class MockAssetDataSource implements AssetDataSource {
  private readonly activityLog = inject(ActivityLogService);

  private assets: Asset[] = [
    {
      id: 'asset-1',
      assetTag: 'AST-1001',
      name: 'Dell Latitude 7440',
      category: 'Laptop',
      manufacturer: 'Dell',
      model: 'Latitude 7440',
      serialNumber: 'SN-20451',
      status: 'assigned',
      condition: 'good',
      criticality: 'high',
      assignedTo: { id: 'emp-1', name: 'Ahmed Hassan' },
      department: 'IT',
      locationId: 'loc-cairo',
      purchaseDate: '2025-03-10',
      purchaseCost: 3200,
      warrantyExpiry: '2027-03-10',
      createdAt: '2025-03-10T09:00:00Z',
      updatedAt: '2025-11-20T14:30:00Z',
    },
    {
      id: 'asset-2',
      assetTag: 'AST-1002',
      name: 'Lenovo ThinkPad E16',
      category: 'Laptop',
      manufacturer: 'Lenovo',
      model: 'ThinkPad E16',
      serialNumber: 'SN-20452',
      status: 'available',
      condition: 'new',
      criticality: 'medium',
      department: 'IT',
      locationId: 'loc-new-cairo',
      purchaseDate: '2026-01-15',
      purchaseCost: 2800,
      warrantyExpiry: '2028-01-15',
      createdAt: '2026-01-15T10:00:00Z',
      updatedAt: '2026-01-15T10:00:00Z',
    },
    {
      id: 'asset-3',
      assetTag: 'AST-1003',
      name: 'HP EliteDisplay 27',
      category: 'Monitor',
      manufacturer: 'HP',
      model: 'EliteDisplay E27',
      serialNumber: 'SN-30118',
      status: 'available',
      condition: 'good',
      criticality: 'low',
      department: 'Operations',
      locationId: 'loc-alexandria',
      purchaseDate: '2024-08-20',
      purchaseCost: 620,
      warrantyExpiry: '2027-08-20',
      createdAt: '2024-08-20T11:00:00Z',
      updatedAt: '2024-09-01T09:15:00Z',
    },
    {
      id: 'asset-4',
      assetTag: 'AST-1004',
      name: 'Cisco Catalyst 9300',
      category: 'Network Device',
      manufacturer: 'Cisco',
      model: 'C9300-24T',
      serialNumber: 'SN-CAT9300-44',
      status: 'maintenance',
      condition: 'damaged',
      criticality: 'critical',
      department: 'IT',
      locationId: 'loc-cairo',
      purchaseDate: '2022-12-05',
      purchaseCost: 9800,
      warrantyExpiry: '2026-12-20',
      createdAt: '2022-12-05T08:30:00Z',
      updatedAt: '2026-12-10T16:00:00Z',
    },
    {
      id: 'asset-5',
      assetTag: 'AST-1005',
      name: 'iPhone 15 Pro',
      category: 'Mobile',
      manufacturer: 'Apple',
      model: 'A3102',
      serialNumber: 'SN-IP15-8821',
      status: 'assigned',
      condition: 'good',
      criticality: 'high',
      assignedTo: { id: 'emp-2', name: 'Sara Ibrahim' },
      department: 'HR',
      locationId: 'loc-cairo',
      purchaseDate: '2025-09-12',
      purchaseCost: 1450,
      warrantyExpiry: '2026-12-30',
      createdAt: '2025-09-12T12:00:00Z',
      updatedAt: '2025-12-01T10:30:00Z',
    },
    {
      id: 'asset-6',
      assetTag: 'AST-1006',
      name: 'Dell Precision 3660',
      category: 'Desktop',
      manufacturer: 'Dell',
      model: 'Precision 3660',
      serialNumber: 'SN-DP3660-71',
      status: 'retired',
      condition: 'fair',
      criticality: 'medium',
      department: 'Finance',
      locationId: 'loc-alexandria',
      purchaseDate: '2021-02-14',
      purchaseCost: 2100,
      warrantyExpiry: '2024-02-14',
      createdAt: '2021-02-14T09:00:00Z',
      updatedAt: '2026-06-18T13:00:00Z',
    },
    {
      id: 'asset-7',
      assetTag: 'AST-1007',
      name: 'HP LaserJet Enterprise',
      category: 'Printer',
      manufacturer: 'HP',
      model: 'M608dn',
      serialNumber: 'SN-HPM608-221',
      status: 'available',
      condition: 'good',
      criticality: 'medium',
      department: 'Operations',
      locationId: 'loc-new-cairo',
      purchaseDate: '2024-11-03',
      purchaseCost: 1100,
      warrantyExpiry: '2027-11-03',
      createdAt: '2024-11-03T08:45:00Z',
      updatedAt: '2025-01-08T11:20:00Z',
    },
    {
      id: 'asset-8',
      assetTag: 'AST-1008',
      name: 'Dell PowerEdge R760',
      category: 'Server',
      manufacturer: 'Dell',
      model: 'PowerEdge R760',
      serialNumber: 'SN-R760-5542',
      status: 'assigned',
      condition: 'new',
      criticality: 'critical',
      department: 'IT',
      locationId: 'loc-cairo',
      purchaseDate: '2026-02-05',
      purchaseCost: 12500,
      warrantyExpiry: '2029-02-05',
      createdAt: '2026-02-05T09:30:00Z',
      updatedAt: '2026-02-05T09:30:00Z',
    },
    {
      id: 'asset-9',
      assetTag: 'AST-1009',
      name: 'Samsung Galaxy Tab S9',
      category: 'Mobile',
      manufacturer: 'Samsung',
      model: 'Tab S9',
      serialNumber: 'SN-TABS9-109',
      status: 'lost',
      condition: 'fair',
      criticality: 'high',
      assignedTo: { id: 'emp-3', name: 'Omar Khaled' },
      department: 'Marketing',
      locationId: 'loc-alexandria',
      purchaseDate: '2025-04-25',
      purchaseCost: 980,
      warrantyExpiry: '2027-04-25',
      createdAt: '2025-04-25T13:20:00Z',
      updatedAt: '2026-10-04T15:10:00Z',
    },
    {
      id: 'asset-10',
      assetTag: 'AST-1010',
      name: 'Lenovo IdeaCentre 5',
      category: 'Desktop',
      manufacturer: 'Lenovo',
      model: 'IdeaCentre 5',
      serialNumber: 'SN-IC5-4431',
      status: 'maintenance',
      condition: 'damaged',
      criticality: 'low',
      department: 'Finance',
      locationId: 'loc-cairo',
      purchaseDate: '2023-06-17',
      purchaseCost: 860,
      warrantyExpiry: '2026-06-17',
      createdAt: '2023-06-17T10:00:00Z',
      updatedAt: '2026-11-28T09:40:00Z',
    },
  ];

  getAssets(query: AssetQuery): Observable<AssetPage> {
    let items = [...this.assets];
    const search = query.search.trim().toLocaleLowerCase();

    if (search) {
      items = items.filter((asset) =>
        [asset.name, asset.assetTag, asset.serialNumber, asset.assignedTo?.name ?? ''].some(
          (value) => value.toLocaleLowerCase().includes(search),
        ),
      );
    }

    if (query.filters.categories.length)
      items = items.filter((asset) => query.filters.categories.includes(asset.category));
    if (query.filters.statuses.length)
      items = items.filter((asset) => query.filters.statuses.includes(asset.status));
    if (query.filters.criticalities.length)
      items = items.filter((asset) => query.filters.criticalities.includes(asset.criticality));
    if (query.filters.locations.length)
      items = items.filter((asset) => query.filters.locations.includes(asset.locationId));
    if (query.filters.departments.length)
      items = items.filter((asset) => query.filters.departments.includes(asset.department ?? ''));
    if (query.filters.conditions.length)
      items = items.filter((asset) => query.filters.conditions.includes(asset.condition));

    items.sort((a, b) => {
      const aValue = a[query.sortField] ?? '';
      const bValue = b[query.sortField] ?? '';
      const result = String(aValue).localeCompare(String(bValue), undefined, { numeric: true });
      return query.sortOrder === 'asc' ? result : -result;
    });

    const total = items.length;
    const start = (query.page - 1) * query.pageSize;
    const pageItems = items.slice(start, start + query.pageSize);

    return of({ items: pageItems, total, page: query.page, pageSize: query.pageSize }).pipe(
      delay(220),
    );
  }

  getAsset(id: string): Observable<Asset | undefined> {
    return of(this.assets.find((asset) => asset.id === id)).pipe(delay(220));
  }

  getSummary(): Observable<AssetSummary> {
    return of({
      total: this.assets.length,
      available: this.assets.filter((asset) => asset.status === 'available').length,
      assigned: this.assets.filter((asset) => asset.status === 'assigned').length,
      maintenance: this.assets.filter((asset) => asset.status === 'maintenance').length,
      retired: this.assets.filter((asset) => asset.status === 'retired').length,
    }).pipe(delay(120));
  }

  createAsset(asset: Omit<Asset, 'id' | 'createdAt' | 'updatedAt'>): Observable<Asset> {
    if (!this.isAssetTagAvailableSync(asset.assetTag)) {
      return throwError(() => new Error('Asset Tag already exists'));
    }

    const now = new Date().toISOString();
    const created: Asset = { ...asset, id: `asset-${Date.now()}`, createdAt: now, updatedAt: now };
    this.assets = [created, ...this.assets];
    this.activityLog.record({
      entityType: 'asset',
      entityId: created.id,
      entityName: created.name,
      action: 'created',
    });
    return of(created).pipe(delay(220));
  }

  updateAsset(id: string, changes: Partial<Asset>): Observable<Asset> {
    const index = this.assets.findIndex((asset) => asset.id === id);
    if (index < 0) return throwError(() => new Error('Asset not found'));

    if (changes.assetTag && !this.isAssetTagAvailableSync(changes.assetTag, id)) {
      return throwError(() => new Error('Asset Tag already exists'));
    }

    const existing = this.assets[index];
    const updated = { ...existing, ...changes, updatedAt: new Date().toISOString() };
    this.assets = this.assets.map((asset) => (asset.id === id ? updated : asset));
    this.activityLog.record({
      entityType: 'asset',
      entityId: updated.id,
      entityName: updated.name,
      action: 'updated',
      changedFields: this.changedFields(existing, updated),
    });
    return of(updated).pipe(delay(220));
  }

  updateAssignedPersonName(personId: string, name: string): Observable<number> {
    let count = 0;
    const updatedAt = new Date().toISOString();

    this.assets = this.assets.map((asset) => {
      if (asset.assignedTo?.id !== personId) return asset;

      count++;
      return {
        ...asset,
        assignedTo: { ...asset.assignedTo, name },
        updatedAt,
      };
    });

    return of(count).pipe(delay(220));
  }

  isAssetTagAvailable(assetTag: string, excludedId?: string): Observable<boolean> {
    return of(this.isAssetTagAvailableSync(assetTag, excludedId));
  }

  private isAssetTagAvailableSync(assetTag: string, excludedId?: string): boolean {
    return !this.assets.some(
      (asset) =>
        asset.id !== excludedId &&
        asset.assetTag.toLocaleLowerCase() === assetTag.trim().toLocaleLowerCase(),
    );
  }

  private changedFields(before: Asset, after: Asset): string[] {
    const excludedFields = new Set(['id', 'assetTag', 'createdAt', 'updatedAt']);
    const previous = before as unknown as Record<string, unknown>;
    const current = after as unknown as Record<string, unknown>;

    return Object.keys(current).filter(
      (field) =>
        !excludedFields.has(field) &&
        JSON.stringify(previous[field]) !== JSON.stringify(current[field]),
    );
  }
}
