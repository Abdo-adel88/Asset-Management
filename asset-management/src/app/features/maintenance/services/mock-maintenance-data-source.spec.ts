import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { MockMaintenanceDataSource } from './mock-maintenance-data-source';

describe('MockMaintenanceDataSource', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [MockMaintenanceDataSource],
    });
  });

  it('seeds deterministic work orders for existing assets', async () => {
    const source = TestBed.inject(MockMaintenanceDataSource);
    const workOrders = await firstValueFrom(source.getWorkOrders());

    expect(workOrders.map(({ id }) => id)).toEqual([
      'wo-seed-1',
      'wo-seed-2',
      'wo-seed-3',
      'wo-seed-4',
    ]);
    expect(workOrders.map(({ status }) => status)).toEqual([
      'open',
      'inProgress',
      'completed',
      'cancelled',
    ]);
    expect(workOrders.map(({ assetId }) => assetId)).toEqual([
      'asset-1',
      'asset-3',
      'asset-5',
      'asset-7',
    ]);
  });

  it('returns clones instead of exposing stored work orders', async () => {
    const source = TestBed.inject(MockMaintenanceDataSource);
    const workOrders = await firstValueFrom(source.getWorkOrders());
    workOrders[0].title = 'Mutated';

    const fresh = await firstValueFrom(source.getWorkOrders());
    expect(fresh[0].title).not.toBe('Mutated');
  });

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
    expect(created.title).toBe('Replace battery');

    const updated = await firstValueFrom(
      source.updateWorkOrder(created.id, { status: 'inProgress' }),
    );
    expect(updated).toEqual({ ...created, status: 'inProgress' });
  });

  it('reports a missing work order when updating an unknown ID', async () => {
    const source = TestBed.inject(MockMaintenanceDataSource);

    await expect(
      firstValueFrom(source.updateWorkOrder('missing', { status: 'completed' })),
    ).rejects.toThrow('Work order not found');
  });
});
