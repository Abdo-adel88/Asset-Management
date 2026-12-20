import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { ActivityLogService } from '../../../core/activity-log.service';
import { Asset } from '../../assets/models/asset.model';
import { ASSET_DATA_SOURCE } from '../../assets/services/asset-data-source';
import { MAINTENANCE_DATA_SOURCE } from './maintenance-data-source';
import { MaintenanceService } from './maintenance.service';
import { MaintenanceWorkOrder } from '../models/maintenance.model';

describe('MaintenanceService', () => {
  const assets: Asset[] = [
    {
      id: 'asset-1',
      assetTag: 'AST-1001',
      name: 'Dell Laptop',
      category: 'Laptop',
      manufacturer: 'Dell',
      serialNumber: 'SN-1',
      status: 'assigned',
      condition: 'good',
      criticality: 'high',
      locationId: 'loc-cairo',
      purchaseDate: '2025-01-01',
      createdAt: '2025-01-01',
      updatedAt: '2025-01-01',
    },
    {
      id: 'asset-2',
      assetTag: 'AST-1002',
      name: 'HP Monitor',
      category: 'Monitor',
      manufacturer: 'HP',
      serialNumber: 'SN-2',
      status: 'maintenance',
      condition: 'damaged',
      criticality: 'medium',
      locationId: 'loc-cairo',
      purchaseDate: '2025-02-01',
      createdAt: '2025-02-01',
      updatedAt: '2025-02-01',
    },
    {
      id: 'asset-3',
      assetTag: 'AST-1003',
      name: 'Cisco Switch',
      category: 'Network Device',
      manufacturer: 'Cisco',
      serialNumber: 'SN-3',
      status: 'available',
      condition: 'good',
      criticality: 'low',
      locationId: 'loc-alexandria',
      purchaseDate: '2025-03-01',
      createdAt: '2025-03-01',
      updatedAt: '2025-03-01',
    },
  ];

  const workOrders: MaintenanceWorkOrder[] = [
    {
      id: 'wo-1',
      assetId: 'asset-1',
      title: 'Battery replacement',
      description: 'Replace a worn battery.',
      priority: 'urgent',
      status: 'open',
      reportedAt: '2026-12-01',
    },
    {
      id: 'wo-2',
      assetId: 'asset-2',
      title: 'Display repair',
      description: 'Repair flickering display.',
      priority: 'high',
      status: 'inProgress',
      reportedAt: '2026-12-02',
    },
    {
      id: 'wo-3',
      assetId: 'asset-3',
      title: 'Network inspection',
      description: 'Inspect intermittent connection.',
      priority: 'medium',
      status: 'completed',
      reportedAt: '2026-12-03',
    },
  ];

  function createService() {
    TestBed.configureTestingModule({
      providers: [
        MaintenanceService,
        {
          provide: MAINTENANCE_DATA_SOURCE,
          useValue: {
            getWorkOrders: () => of(workOrders),
            createWorkOrder: vi.fn((input: Omit<MaintenanceWorkOrder, 'id'>) =>
              of({ ...input, id: 'wo-created' }),
            ),
            updateWorkOrder: vi.fn(
              (id: string, changes: Partial<Omit<MaintenanceWorkOrder, 'id'>>) =>
                of({ ...workOrders[0], ...changes, id }),
            ),
          },
        },
        {
          provide: ASSET_DATA_SOURCE,
          useValue: {
            getAssets: (query: { page: number; pageSize: number }) =>
              of({
                items: assets,
                total: assets.length,
                page: query.page,
                pageSize: query.pageSize,
              }),
            getAsset: (id: string) => of(assets.find((asset) => asset.id === id)),
          },
        },
      ],
    });
    return TestBed.inject(MaintenanceService);
  }

  it('joins asset labels and computes full-dataset counts before filtering', async () => {
    const service = createService();
    const directory = await firstValueFrom(
      service.getDirectory({ search: '', statuses: ['open'], priorities: [] }),
    );

    expect(directory.workOrders).toHaveLength(1);
    expect(directory.workOrders[0]).toMatchObject({
      assetTag: 'AST-1001',
      assetName: 'Dell Laptop',
    });
    expect(directory.assets).toEqual([
      { id: 'asset-1', assetTag: 'AST-1001', name: 'Dell Laptop' },
      { id: 'asset-2', assetTag: 'AST-1002', name: 'HP Monitor' },
      { id: 'asset-3', assetTag: 'AST-1003', name: 'Cisco Switch' },
    ]);
    expect(directory.summary).toEqual({ total: 3, open: 1, inProgress: 1, completed: 1 });
  });

  it('searches case-insensitively across work orders and joined asset labels', async () => {
    const service = createService();
    const byTitle = await firstValueFrom(
      service.getDirectory({ search: '  BATTERY ', statuses: [], priorities: [] }),
    );
    const byAsset = await firstValueFrom(
      service.getDirectory({ search: ' ast-1002 ', statuses: [], priorities: [] }),
    );

    expect(byTitle.workOrders.map(({ id }) => id)).toEqual(['wo-1']);
    expect(byAsset.workOrders.map(({ id }) => id)).toEqual(['wo-2']);
  });

  it('combines status and priority filters with AND and values within each with OR', async () => {
    const service = createService();
    const directory = await firstValueFrom(
      service.getDirectory({
        search: '',
        statuses: ['open', 'inProgress'],
        priorities: ['urgent', 'high'],
      }),
    );

    expect(directory.workOrders.map(({ id }) => id)).toEqual(['wo-1', 'wo-2']);
  });

  it('rejects create and update when an asset reference does not exist', async () => {
    const service = createService();
    const eventCount = getRecordedEvents().length;
    const input = {
      assetId: 'missing',
      title: 'Repair',
      description: 'Repair needed.',
      priority: 'high' as const,
      status: 'open' as const,
      reportedAt: '2026-12-20',
    };

    await expect(firstValueFrom(service.createWorkOrder(input))).rejects.toThrow('Asset not found');
    await expect(
      firstValueFrom(service.updateWorkOrder('wo-1', { assetId: 'missing' })),
    ).rejects.toThrow('Asset not found');
    expect(getRecordedEvents()).toHaveLength(eventCount);
  });

  it('records successful work-order creation and updates with changed field names only', async () => {
    const service = createService();
    const eventCount = getRecordedEvents().length;
    const created = await firstValueFrom(
      service.createWorkOrder({
        assetId: 'asset-1',
        title: 'Keyboard replacement',
        description: 'Replace a damaged keyboard.',
        priority: 'high',
        status: 'open',
        reportedAt: '2026-12-20',
      }),
    );
    const updated = await firstValueFrom(
      service.updateWorkOrder('wo-1', {
        assetId: 'asset-3',
        title: 'Battery replacement - urgent',
        priority: 'high',
        status: 'inProgress',
        reportedAt: '2026-12-10',
        scheduledFor: '2026-12-21',
      }),
    );

    expect(getRecordedEvents()).toHaveLength(eventCount + 2);
    expect(getRecordedEvents()[1]).toMatchObject({
      entityType: 'workOrder',
      entityId: created.id,
      entityName: 'Keyboard replacement',
      action: 'created',
    });
    expect(getRecordedEvents()[0]).toMatchObject({
      entityType: 'workOrder',
      entityId: updated.id,
      entityName: 'Battery replacement - urgent',
      action: 'updated',
      changedFields: ['title', 'priority', 'status', 'reportedAt', 'scheduledFor'],
    });
    expect(getRecordedEvents()[0].changedFields).not.toContain('assetId');
    expect(getRecordedEvents()[0].changedFields).not.toContain('2026-12-10');
    expect(getRecordedEvents()[0].changedFields).not.toContain('2026-12-21');
  });

  it('records changed business-date field names for date-only updates', async () => {
    const service = createService();

    await firstValueFrom(
      service.updateWorkOrder('wo-1', {
        reportedAt: '2026-12-10',
        scheduledFor: '2026-12-21',
      }),
    );

    expect(getRecordedEvents()[0].changedFields).toEqual(['reportedAt', 'scheduledFor']);
    expect(getRecordedEvents()[0].changedFields).not.toContain('2026-12-10');
    expect(getRecordedEvents()[0].changedFields).not.toContain('2026-12-21');
  });

  it('does not record work-order writes rejected by the source', async () => {
    const service = createService();
    const source = TestBed.inject(MAINTENANCE_DATA_SOURCE);
    const eventCount = getRecordedEvents().length;
    vi.spyOn(source, 'createWorkOrder').mockReturnValue(
      throwError(() => new Error('create failed')),
    );
    vi.spyOn(source, 'updateWorkOrder').mockReturnValue(
      throwError(() => new Error('update failed')),
    );

    await expect(
      firstValueFrom(
        service.createWorkOrder({
          assetId: 'asset-1',
          title: 'Keyboard replacement',
          description: 'Replace a damaged keyboard.',
          priority: 'high',
          status: 'open',
          reportedAt: '2026-12-20',
        }),
      ),
    ).rejects.toThrow('create failed');
    await expect(
      firstValueFrom(service.updateWorkOrder('wo-1', { title: 'Repair update' })),
    ).rejects.toThrow('update failed');

    expect(getRecordedEvents()).toHaveLength(eventCount);
  });
});

function getRecordedEvents() {
  return TestBed.inject(ActivityLogService).events().filter((event) => !event.isSample);
}
