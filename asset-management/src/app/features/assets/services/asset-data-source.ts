import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { Asset, AssetPage, AssetQuery, AssetSummary } from '../models/asset.model';

export const ASSET_DATA_SOURCE = new InjectionToken<AssetDataSource>('ASSET_DATA_SOURCE');

export interface AssetDataSource {
  getAssets(query: AssetQuery): Observable<AssetPage>;
  getAsset(id: string): Observable<Asset | undefined>;
  getSummary(): Observable<AssetSummary>;
  createAsset(asset: Omit<Asset, 'id' | 'createdAt' | 'updatedAt'>): Observable<Asset>;
  updateAsset(id: string, changes: Partial<Asset>): Observable<Asset>;
  updateAssignedPersonName(personId: string, name: string): Observable<number>;
  isAssetTagAvailable(assetTag: string, excludedId?: string): Observable<boolean>;
}
