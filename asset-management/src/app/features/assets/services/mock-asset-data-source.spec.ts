import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { ActivityLogService } from '../../../core/activity-log.service';
import { Asset } from '../models/asset.model';
import { MockAssetDataSource } from './mock-asset-data-source';

describe('MockAssetDataSource', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [MockAssetDataSource],
    });
  });

  it('records a successful asset create but not a rejected duplicate tag', async () => {
    const source = TestBed.inject(MockAssetDataSource);
    const before = sessionEvents().length;

    const created = await firstValueFrom(source.createAsset(validAssetInput));
    expect(sessionEvents()).toHaveLength(before + 1);
    expect(sessionEvents()[0]).toMatchObject({
      entityType: 'asset',
      entityId: created.id,
      entityName: validAssetInput.name,
      action: 'created',
      isSample: false,
    });

    await expect(firstValueFrom(source.createAsset(validAssetInput))).rejects.toThrow(
      'Asset Tag already exists',
    );
    expect(sessionEvents()).toHaveLength(before + 1);
  });

  it('records only changed field names for successful asset updates', async () => {
    const source = TestBed.inject(MockAssetDataSource);
    const before = sessionEvents().length;

    const updated = await firstValueFrom(source.updateAsset('asset-1', {
      assetTag: 'AST-1001-UPDATED',
      name: 'Updated laptop',
      criticality: 'medium',
    }));

    expect(sessionEvents()).toHaveLength(before + 1);
    expect(sessionEvents()[0]).toMatchObject({
      entityType: 'asset',
      entityId: updated.id,
      entityName: updated.name,
      action: 'updated',
      changedFields: ['name', 'criticality'],
      isSample: false,
    });
  });

  it('does not record failed or related assigned-person name updates', async () => {
    const source = TestBed.inject(MockAssetDataSource);
    const before = sessionEvents().length;

    await expect(firstValueFrom(source.updateAsset('missing', { name: 'Missing' })))
      .rejects.toThrow('Asset not found');
    await firstValueFrom(source.updateAssignedPersonName('emp-1', 'Ahmed Updated'));

    expect(sessionEvents()).toHaveLength(before);
  });

  it('updates assigned employee display names by stable person ID only', async () => {
    const source = TestBed.inject(MockAssetDataSource);
    const before = await firstValueFrom(source.getAsset('asset-1'));
    const anotherBefore = await firstValueFrom(source.getAsset('asset-5'));

    const updatedCount = await firstValueFrom(
      source.updateAssignedPersonName('emp-1', 'Ahmed Updated'),
    );
    expect(updatedCount).toBe(1);

    const after = await firstValueFrom(source.getAsset('asset-1'));
    const anotherAfter = await firstValueFrom(source.getAsset('asset-5'));

    expect(after?.assignedTo?.name).toBe('Ahmed Updated');
    expect(after?.assignedTo?.id).toBe(before?.assignedTo?.id);
    expect(after?.id).toBe(before?.id);
    expect(after?.status).toBe(before?.status);
    expect(anotherAfter).toEqual(anotherBefore);
  });

  it('filters assets by stable location ID', async () => {
    const source = TestBed.inject(MockAssetDataSource);
    const result = await firstValueFrom(
      source.getAssets({
        search: '',
        filters: {
          categories: [],
          statuses: [],
          criticalities: [],
          locations: ['loc-cairo'],
          departments: [],
          conditions: [],
        },
        sortField: 'name',
        sortOrder: 'asc',
        page: 1,
        pageSize: 10,
      }),
    );

    expect(result.total).toBe(5);
    expect(result.items.map((asset) => asset.id)).toEqual([
      'asset-4',
      'asset-1',
      'asset-8',
      'asset-5',
      'asset-10',
    ]);
  });
});

const validAssetInput: Omit<Asset, 'id' | 'createdAt' | 'updatedAt'> = {
  assetTag: 'AST-NEW',
  name: 'New test laptop',
  category: 'Laptop',
  manufacturer: 'Test',
  serialNumber: 'SN-NEW',
  status: 'available',
  condition: 'new',
  criticality: 'high',
  locationId: 'loc-cairo',
  purchaseDate: '2026-01-01',
};

function sessionEvents() {
  return TestBed.inject(ActivityLogService).events().filter((event) => !event.isSample);
}
