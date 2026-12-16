import { firstValueFrom, of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { Asset, AssetQuery } from '../models/asset.model';
import { AssetDataSource } from './asset-data-source';
import { getAllAssets } from './get-all-assets';

describe('getAllAssets', () => {
  it('reads sequential 1000-row pages until the reported total is covered', async () => {
    const firstPage = Array.from({ length: 1000 }, (_, index) => makeAsset(`asset-${index}`));
    const secondPage = [makeAsset('asset-1000')];
    const getAssets = vi.fn((query: AssetQuery) =>
      of(query.page === 1
        ? { items: firstPage, total: 1001, page: 1, pageSize: 1000 }
        : { items: secondPage, total: 1001, page: 2, pageSize: 1000 }),
    );

    const assets = await firstValueFrom(
      getAllAssets({ getAssets } as Pick<AssetDataSource, 'getAssets'>, {
        search: '',
        filters: {
          categories: [],
          statuses: [],
          criticalities: [],
          locations: [],
          departments: [],
          conditions: [],
        },
        sortField: 'createdAt',
        sortOrder: 'desc',
        page: 1,
        pageSize: 1000,
      }),
    );

    expect(assets).toHaveLength(1001);
    expect(assets.at(-1)?.id).toBe('asset-1000');
    expect(getAssets.mock.calls.map(([query]) => query.page)).toEqual([1, 2]);
    expect(getAssets.mock.calls.every(([query]) => query.pageSize === 1000)).toBe(true);
    expect(getAssets.mock.calls[1][0]).toMatchObject({
      sortField: 'createdAt',
      sortOrder: 'desc',
      filters: {
        categories: [],
        statuses: [],
        criticalities: [],
        locations: [],
        departments: [],
        conditions: [],
      },
    });
  });

  it('propagates source errors', async () => {
    const failure = new Error('asset page failed');
    const getAssets = vi.fn((query: AssetQuery) =>
      query.page === 1
        ? of({ items: [makeAsset('first-page')], total: 1001, page: 1, pageSize: 1000 })
        : throwError(() => failure),
    );

    await expect(firstValueFrom(getAllAssets(
        { getAssets } as Pick<AssetDataSource, 'getAssets'>,
        {
          search: '',
          filters: {
            categories: [],
            statuses: [],
            criticalities: [],
            locations: [],
            departments: [],
            conditions: [],
          },
          sortField: 'createdAt',
          sortOrder: 'desc',
          page: 1,
          pageSize: 1000,
        },
      ))).rejects.toBe(failure);
  });
});

function makeAsset(id: string): Asset {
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
    locationId: 'loc-cairo',
    purchaseDate: '2025-01-01',
    createdAt: '2025-01-01',
    updatedAt: '2025-01-01',
  };
}
