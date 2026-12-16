import { Injectable, inject } from '@angular/core';
import { Observable, combineLatest, map, switchMap, throwError } from 'rxjs';
import { ASSET_DATA_SOURCE } from '../../assets/services/asset-data-source';
import { getAllAssets } from '../../assets/services/get-all-assets';
import { PEOPLE_DATA_SOURCE } from '../../people/services/people-data-source';
import { Location, LocationDirectoryRow } from '../models/location.model';
import { LOCATION_DATA_SOURCE } from './location-data-source';

@Injectable({ providedIn: 'root' })
export class LocationsService {
  private readonly source = inject(LOCATION_DATA_SOURCE);
  private readonly assetSource = inject(ASSET_DATA_SOURCE);
  private readonly peopleSource = inject(PEOPLE_DATA_SOURCE);

  getLocations(): Observable<Location[]> {
    return this.source.getLocations();
  }

  getDirectory(search: string): Observable<LocationDirectoryRow[]> {
    return combineLatest([
      this.getLocations(),
      getAllAssets(this.assetSource, {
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
      this.peopleSource.getPeople(),
    ]).pipe(
      map(([locations, assets, people]) => {
        const assetCounts = new Map<string, number>();
        for (const asset of assets) {
          assetCounts.set(asset.locationId, (assetCounts.get(asset.locationId) ?? 0) + 1);
        }

        const employeeCounts = new Map<string, number>();
        for (const person of people) {
          employeeCounts.set(person.locationId, (employeeCounts.get(person.locationId) ?? 0) + 1);
        }

        const normalizedSearch = search.trim().toLocaleLowerCase();
        return locations
          .map((location) => ({
            ...location,
            assignedAssetsCount: assetCounts.get(location.id) ?? 0,
            employeeCount: employeeCounts.get(location.id) ?? 0,
          }))
          .filter((location) => location.name.toLocaleLowerCase().includes(normalizedSearch));
      }),
    );
  }

  createLocation(name: string): Observable<Location> {
    const trimmedName = name.trim();
    if (!trimmedName) {
      return throwError(() => new Error('Location name is required'));
    }

    return this.source.isNameAvailable(trimmedName).pipe(
      switchMap((available) =>
        available
          ? this.source.createLocation(trimmedName)
          : throwError(() => new Error('Location name already exists')),
      ),
    );
  }

  updateLocation(id: string, name: string): Observable<Location> {
    const trimmedName = name.trim();
    if (!trimmedName) {
      return throwError(() => new Error('Location name is required'));
    }

    return this.source.isNameAvailable(trimmedName, id).pipe(
      switchMap((available) =>
        available
          ? this.source.updateLocation(id, trimmedName)
          : throwError(() => new Error('Location name already exists')),
      ),
    );
  }

  deleteLocation(id: string): Observable<void> {
    return this.getDirectory('').pipe(
      switchMap((directory) => {
        const location = directory.find((row) => row.id === id);
        if (!location) return throwError(() => new Error('Location not found'));
        if (location.assignedAssetsCount > 0 || location.employeeCount > 0) {
          return throwError(() => new Error('Location is in use'));
        }
        return this.source.deleteLocation(id);
      }),
    );
  }

  isNameAvailable(name: string, excludedId?: string): Observable<boolean> {
    const trimmedName = name.trim();
    return this.source.isNameAvailable(trimmedName, excludedId);
  }
}
