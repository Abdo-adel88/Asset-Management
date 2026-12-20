import { Injectable, inject } from '@angular/core';
import { Observable, combineLatest, switchMap, throwError } from 'rxjs';
import { map, tap } from 'rxjs/operators';
import { ActivityLogService } from '../../../core/activity-log.service';
import { Asset } from '../../assets/models/asset.model';
import { ASSET_DATA_SOURCE } from '../../assets/services/asset-data-source';
import { getAllAssets } from '../../assets/services/get-all-assets';
import {
  PeopleDirectory,
  PeopleQuery,
  Person,
  PersonDetails,
  PersonDirectoryRow,
} from '../models/person.model';
import { PEOPLE_DATA_SOURCE } from './people-data-source';

@Injectable({ providedIn: 'root' })
export class PeopleService {
  private readonly peopleSource = inject(PEOPLE_DATA_SOURCE);
  private readonly assetSource = inject(ASSET_DATA_SOURCE);
  private readonly activityLog = inject(ActivityLogService);

  getDirectory(query: PeopleQuery): Observable<PeopleDirectory> {
    return combineLatest([
      this.peopleSource.getPeople(),
      getAllAssets(this.assetSource, this.unfilteredAssetQuery()),
    ]).pipe(
      map(([people, assets]) => {
        const assetMap = this.buildAssetMap(assets);
        const rows = people.map((person) => this.toDirectoryRow(person, assetMap));
        const summary = {
          total: rows.length,
          withAssignedAssets: rows.filter((person) => person.assignedAssetsCount > 0).length,
          withoutAssignedAssets: rows.filter((person) => person.assignedAssetsCount === 0).length,
        };

        return {
          summary,
          people: rows.filter((person) => this.matchesQuery(person, query)),
        };
      }),
    );
  }

  getPersonDetails(id: string): Observable<PersonDetails | undefined> {
    return combineLatest([
      this.peopleSource.getPerson(id),
      getAllAssets(this.assetSource, this.unfilteredAssetQuery()),
    ]).pipe(
      map(([person, assets]) => {
        if (!person) return undefined;
        const assetMap = this.buildAssetMap(assets);
        return {
          ...this.toDirectoryRow(person, assetMap),
          assets: assetMap.get(person.id) ?? [],
        };
      }),
    );
  }

  createPerson(person: Omit<Person, 'id'>): Observable<Person> {
    return this.peopleSource.isIdentityAvailable(person.employeeId, person.email).pipe(
      switchMap((available) =>
        available
          ? this.peopleSource.createPerson(person).pipe(
              tap((created) =>
                this.activityLog.record({
                  entityType: 'person',
                  entityId: created.id,
                  entityName: created.name,
                  action: 'created',
                }),
              ),
            )
          : throwError(() => new Error('Employee ID or email already exists')),
      ),
    );
  }

  updatePerson(id: string, changes: Partial<Person>): Observable<Person> {
    return this.peopleSource.getPerson(id).pipe(
      switchMap((existing) => {
        if (!existing) return throwError(() => new Error('Person not found'));

        const normalizedChanges =
          changes.name === undefined ? changes : { ...changes, name: changes.name.trim() };
        const employeeId = normalizedChanges.employeeId ?? existing.employeeId;
        const email = normalizedChanges.email ?? existing.email;
        return this.peopleSource.isIdentityAvailable(employeeId, email, id).pipe(
          switchMap((available) => {
            if (!available) {
              return throwError(() => new Error('Employee ID or email already exists'));
            }

            const synchronize =
              normalizedChanges.name !== undefined &&
              this.normalize(existing.name) !== this.normalize(normalizedChanges.name)
              ? this.assetSource.updateAssignedPersonName(id, normalizedChanges.name)
              : undefined;

            if (synchronize) {
              return synchronize.pipe(
                switchMap(() => this.peopleSource.updatePerson(id, normalizedChanges)),
                tap((updated) => this.recordPersonUpdate(existing, updated)),
              );
            }
            return this.peopleSource.updatePerson(id, normalizedChanges).pipe(
              tap((updated) => this.recordPersonUpdate(existing, updated)),
            );
          }),
        );
      }),
    );
  }

  private unfilteredAssetQuery() {
    return {
      search: '',
      filters: {
        categories: [],
        statuses: [],
        criticalities: [],
        locations: [],
        departments: [],
        conditions: [],
      },
      sortField: 'createdAt' as const,
      sortOrder: 'asc' as const,
      page: 1,
      pageSize: 1000,
    };
  }

  private buildAssetMap(assets: Asset[]): Map<string, Asset[]> {
    const map = new Map<string, Asset[]>();
    for (const asset of assets) {
      const personId = asset.assignedTo?.id;
      if (!personId) continue;
      map.set(personId, [...(map.get(personId) ?? []), asset]);
    }
    return map;
  }

  private toDirectoryRow(person: Person, assetMap: Map<string, Asset[]>): PersonDirectoryRow {
    const assets = assetMap.get(person.id) ?? [];
    return {
      ...person,
      assignedAssetsCount: assets.length,
      recordedAssetValue: assets.reduce(
        (total, asset) => total + (typeof asset.purchaseCost === 'number' ? asset.purchaseCost : 0),
        0,
      ),
      hasPartialAssetValue: assets.some((asset) => typeof asset.purchaseCost !== 'number'),
    };
  }

  private matchesQuery(person: PersonDirectoryRow, query: PeopleQuery): boolean {
    const normalizedSearch = query.search.trim().toLocaleLowerCase();
    const matchesSearch =
      !normalizedSearch ||
      [person.name, person.employeeId, person.email].some((value) =>
        value.toLocaleLowerCase().includes(normalizedSearch),
      );
    const matchesDepartments =
      !query.departments.length || query.departments.includes(person.department);
    const matchesLocations =
      !query.locations.length || query.locations.includes(person.locationId);
    const matchesStatuses =
      !query.employmentStatuses.length ||
      query.employmentStatuses.includes(person.employmentStatus);
    const matchesAssets =
      query.hasAssignedAssets === 'all' ||
      (query.hasAssignedAssets === 'yes' && person.assignedAssetsCount > 0) ||
      (query.hasAssignedAssets === 'no' && person.assignedAssetsCount === 0);

    return (
      matchesSearch &&
      matchesDepartments &&
      matchesLocations &&
      matchesStatuses &&
      matchesAssets
    );
  }

  private normalize(value: string): string {
    return value.trim().toLocaleLowerCase();
  }

  private recordPersonUpdate(existing: Person, updated: Person): void {
    const excludedFields = new Set(['id', 'employeeId', 'createdAt', 'updatedAt']);
    const previous = existing as unknown as Record<string, unknown>;
    const current = updated as unknown as Record<string, unknown>;
    const changedFields = Object.keys(current).filter(
      (field) =>
        !excludedFields.has(field) &&
        JSON.stringify(previous[field]) !== JSON.stringify(current[field]),
    );

    this.activityLog.record({
      entityType: 'person',
      entityId: updated.id,
      entityName: updated.name,
      action: 'updated',
      changedFields,
    });
  }
}
