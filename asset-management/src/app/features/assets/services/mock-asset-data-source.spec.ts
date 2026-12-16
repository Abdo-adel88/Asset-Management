import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { MockAssetDataSource } from './mock-asset-data-source';

describe('MockAssetDataSource', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [MockAssetDataSource],
    });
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
