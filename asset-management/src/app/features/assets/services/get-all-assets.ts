import { EMPTY, Observable, expand, reduce } from 'rxjs';
import { Asset, AssetQuery } from '../models/asset.model';
import { AssetDataSource } from './asset-data-source';

const MAX_PAGE_SIZE = 1000;

export function getAllAssets(
  source: Pick<AssetDataSource, 'getAssets'>,
  query: AssetQuery,
): Observable<Asset[]> {
  const pageSize = Math.min(query.pageSize, MAX_PAGE_SIZE);
  return source.getAssets({ ...query, pageSize }).pipe(
    expand((page) =>
      page.page * page.pageSize < page.total
        ? source.getAssets({ ...query, page: page.page + 1, pageSize })
        : EMPTY,
    ),
    reduce((assets, page) => assets.concat(page.items), [] as Asset[]),
  );
}
