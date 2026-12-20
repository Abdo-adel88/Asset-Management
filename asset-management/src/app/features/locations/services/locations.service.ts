import { Injectable, inject } from '@angular/core';
import { Observable, combineLatest, map, switchMap, tap, throwError } from 'rxjs';
import { ActivityLogService } from '../../../core/activity-log.service';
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
  private readonly activityLog = inject(ActivityLogService);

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
      switchMap((available) => {
        if (!available) return throwError(() => new Error('Location name already exists'));

        return this.source.createLocation(trimmedName).pipe(
          tap((created) =>
            this.activityLog.record({
              entityType: 'location',
              entityId: created.id,
              entityName: created.name,
              action: 'created',
            }),
          ),
        );
      }),
    );
  }

  updateLocation(id: string, name: string): Observable<Location> {
    const trimmedName = name.trim();
    if (!trimmedName) {
      return throwError(() => new Error('Location name is required'));
    }

    return this.source.isNameAvailable(trimmedName, id).pipe(
      switchMap((available) => {
        if (!available) return throwError(() => new Error('Location name already exists'));

        return this.source.getLocations().pipe(
          switchMap((locations) => {
            const existing = locations.find((location) => location.id === id);
            return this.source.updateLocation(id, trimmedName).pipe(
              tap((updated) =>
                this.activityLog.record({
                  entityType: 'location',
                  entityId: updated.id,
                  entityName: updated.name,
                  action: 'updated',
                  changedFields: existing?.name === updated.name ? [] : ['name'],
                }),
              ),
            );
          }),
        );
      }),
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
        return this.source.deleteLocation(id).pipe(
          tap({
            complete: () =>
              this.activityLog.record({
                entityType: 'location',
                entityId: location.id,
                entityName: location.name,
                action: 'deleted',
              }),
          }),
        );
      }),
    );
  }

  isNameAvailable(name: string, excludedId?: string): Observable<boolean> {
    const trimmedName = name.trim();
    return this.source.isNameAvailable(trimmedName, excludedId);
  }
}
