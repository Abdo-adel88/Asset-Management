import { TestBed } from '@angular/core/testing';
import { firstValueFrom, lastValueFrom, of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { ActivityLogService } from '../../../core/activity-log.service';
import { Asset, AssetPage, AssetQuery } from '../../assets/models/asset.model';
import { ASSET_DATA_SOURCE, AssetDataSource } from '../../assets/services/asset-data-source';
import { Person } from '../../people/models/person.model';
import { PEOPLE_DATA_SOURCE, PeopleDataSource } from '../../people/services/people-data-source';
import { LOCATION_DATA_SOURCE } from './location-data-source';
import { MockLocationDataSource } from './mock-location-data-source';
import { LocationsService } from './locations.service';

const directoryAssets: Asset[] = [
  makeAsset('asset-cairo-1', 'loc-cairo'),
  makeAsset('asset-cairo-2', 'loc-cairo'),
  makeAsset('asset-alexandria', 'loc-alexandria'),
];

const directoryPeople: Person[] = [
  makePerson('person-active', 'loc-cairo', 'active'),
  makePerson('person-inactive', 'loc-cairo', 'inactive'),
  makePerson('person-alexandria', 'loc-alexandria', 'active'),
];

describe('LocationsService', () => {
  let assetSource: Pick<AssetDataSource, 'getAssets'>;

  beforeEach(() => {
    ({ assetSource } = configureSources(directoryAssets, directoryPeople));
  });

  it('trims names before creating and updating locations', async () => {
    const service = TestBed.inject(LocationsService);

    const created = await firstValueFrom(service.createLocation('  Giza  '));
    expect(created.name).toBe('Giza');

    const updated = await firstValueFrom(service.updateLocation(created.id, '  October  '));
    expect(updated.name).toBe('October');

    const recorded = getRecordedEvents();
    expect(recorded).toHaveLength(2);
    expect(recorded[1]).toMatchObject({
      entityType: 'location',
      entityId: created.id,
      entityName: 'Giza',
      action: 'created',
    });
    expect(recorded[0]).toMatchObject({
      entityType: 'location',
      entityId: created.id,
      entityName: 'October',
      action: 'updated',
      changedFields: ['name'],
    });
  });

  it('rejects duplicate names without mutating the source', async () => {
    const service = TestBed.inject(LocationsService);
    const source = TestBed.inject(MockLocationDataSource);
    const before = await firstValueFrom(source.getLocations());
    const eventCount = getRecordedEvents().length;

    await expect(firstValueFrom(service.createLocation('  cairo  ')))
      .rejects.toThrow('Location name already exists');
    await expect(firstValueFrom(service.updateLocation('loc-alexandria', ' NEW CAIRO ')))
      .rejects.toThrow('Location name already exists');

    expect(await firstValueFrom(source.getLocations())).toEqual(before);
    expect(getRecordedEvents()).toHaveLength(eventCount);
  });

  it('rejects empty normalized names', async () => {
    const service = TestBed.inject(LocationsService);
    const eventCount = getRecordedEvents().length;

    await expect(firstValueFrom(service.createLocation('   ')))
      .rejects.toThrow('Location name is required');
    await expect(firstValueFrom(service.updateLocation('loc-cairo', '\t')))
      .rejects.toThrow('Location name is required');
    expect(getRecordedEvents()).toHaveLength(eventCount);
  });

  it('counts location asset and employee references by stable ID', async () => {
    const service = TestBed.inject(LocationsService);
    const directory = await firstValueFrom(service.getDirectory(''));

    expect(directory).toEqual([
      { id: 'loc-cairo', name: 'Cairo', assignedAssetsCount: 2, employeeCount: 2 },
      { id: 'loc-alexandria', name: 'Alexandria', assignedAssetsCount: 1, employeeCount: 1 },
      { id: 'loc-new-cairo', name: 'New Cairo', assignedAssetsCount: 0, employeeCount: 0 },
    ]);
    expect(assetSource.getAssets).toHaveBeenCalledWith({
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
    });
  });

  it('trims and lowercases location search without changing counts', async () => {
    const service = TestBed.inject(LocationsService);
    const directory = await firstValueFrom(service.getDirectory('  aLeXaNdRiA  '));

    expect(directory).toEqual([
      { id: 'loc-alexandria', name: 'Alexandria', assignedAssetsCount: 1, employeeCount: 1 },
    ]);
  });

  it('deletes a location with no assigned assets or employees', async () => {
    const service = TestBed.inject(LocationsService);
    const deleteSpy = vi.spyOn(TestBed.inject(MockLocationDataSource), 'deleteLocation');
    const eventCount = getRecordedEvents().length;

    await lastValueFrom(service.deleteLocation('loc-new-cairo'), { defaultValue: undefined });

    expect(deleteSpy).toHaveBeenCalledWith('loc-new-cairo');
    expect((await firstValueFrom(service.getLocations())).map(({ id }) => id))
      .not.toContain('loc-new-cairo');
    expect(getRecordedEvents()).toHaveLength(eventCount + 1);
    expect(getRecordedEvents()[0]).toMatchObject({
      entityType: 'location',
      entityId: 'loc-new-cairo',
      entityName: 'New Cairo',
      action: 'deleted',
    });
  });

  it('rejects deletion when only an asset references the location', async () => {
    const { service } = configureSources(
      [makeAsset('asset-cairo', 'loc-cairo')],
      [makePerson('person-alexandria', 'loc-alexandria', 'active')],
    );
    const eventCount = getRecordedEvents().length;

    await expect(lastValueFrom(service.deleteLocation('loc-cairo')))
      .rejects.toThrow('Location is in use');
    expect((await firstValueFrom(service.getLocations())).map(({ id }) => id))
      .toContain('loc-cairo');
    expect(getRecordedEvents()).toHaveLength(eventCount);
  });

  it('rejects deletion when an asset on the second page references the location', async () => {
    const firstPage = Array.from({ length: 1000 }, (_, index) =>
      makeAsset(`asset-other-${index}`, 'loc-alexandria'),
    );
    const secondPage = [makeAsset('asset-cairo-second-page', 'loc-cairo')];
    const pages: AssetPage[] = [
      { items: firstPage, total: 1001, page: 1, pageSize: 1000 },
      { items: secondPage, total: 1001, page: 2, pageSize: 1000 },
    ];
    const { service, assetSource } = configureSources(
      [],
      [makePerson('person-alexandria', 'loc-alexandria', 'active')],
      pages,
    );

    await expect(lastValueFrom(service.deleteLocation('loc-cairo')))
      .rejects.toThrow('Location is in use');
    expect(assetSource.getAssets).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ page: 2, pageSize: 1000, sortOrder: 'desc' }),
    );
  });

  it('rejects deletion when only an employee references the location', async () => {
    const { service } = configureSources(
      [makeAsset('asset-alexandria', 'loc-alexandria')],
      [makePerson('person-cairo', 'loc-cairo', 'inactive')],
    );

    await expect(lastValueFrom(service.deleteLocation('loc-cairo')))
      .rejects.toThrow('Location is in use');
    expect((await firstValueFrom(service.getLocations())).map(({ id }) => id))
      .toContain('loc-cairo');
  });

  it('rejects deletion when the location does not exist', async () => {
    const service = TestBed.inject(LocationsService);
    const deleteSpy = vi.spyOn(TestBed.inject(MockLocationDataSource), 'deleteLocation');
    const eventCount = getRecordedEvents().length;

    await expect(lastValueFrom(service.deleteLocation('loc-unknown')))
      .rejects.toThrow('Location not found');
    expect(deleteSpy).not.toHaveBeenCalled();
    expect(getRecordedEvents()).toHaveLength(eventCount);
  });

  it('does not record location writes rejected by the source', async () => {
    const service = TestBed.inject(LocationsService);
    const source = TestBed.inject(LOCATION_DATA_SOURCE);
    const eventCount = getRecordedEvents().length;
    vi.spyOn(source, 'createLocation').mockReturnValue(
      throwError(() => new Error('create failed')),
    );
    vi.spyOn(source, 'updateLocation').mockReturnValue(
      throwError(() => new Error('update failed')),
    );
    vi.spyOn(source, 'deleteLocation').mockReturnValue(
      throwError(() => new Error('delete failed')),
    );

    await expect(firstValueFrom(service.createLocation('Giza'))).rejects.toThrow('create failed');
    await expect(firstValueFrom(service.updateLocation('loc-cairo', 'Cairo 2')))
      .rejects.toThrow('update failed');
    await expect(lastValueFrom(service.deleteLocation('loc-new-cairo')))
      .rejects.toThrow('delete failed');

    expect(getRecordedEvents()).toHaveLength(eventCount);
  });
});

function getRecordedEvents() {
  return TestBed.inject(ActivityLogService).events().filter((event) => !event.isSample);
}

function configureSources(assets: Asset[], people: Person[], pages?: AssetPage[]) {
  TestBed.resetTestingModule();
  const assetSource: Pick<AssetDataSource, 'getAssets'> = {
    getAssets: vi.fn((query: AssetQuery) =>
      of(pages?.[query.page - 1] ?? {
        items: assets, total: assets.length, page: query.page, pageSize: 1000,
      }),
    ),
  };
  const peopleSource: Pick<PeopleDataSource, 'getPeople'> = {
    getPeople: vi.fn().mockReturnValue(of(people)),
  };
  TestBed.configureTestingModule({
    providers: [
      LocationsService,
      MockLocationDataSource,
      { provide: LOCATION_DATA_SOURCE, useExisting: MockLocationDataSource },
      { provide: ASSET_DATA_SOURCE, useValue: assetSource },
      { provide: PEOPLE_DATA_SOURCE, useValue: peopleSource },
    ],
  });
  return { service: TestBed.inject(LocationsService), assetSource, peopleSource };
}

function makeAsset(id: string, locationId: string): Asset {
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
    locationId,
    purchaseDate: '2025-01-01',
    createdAt: '2025-01-01',
    updatedAt: '2025-01-01',
  };
}

function makePerson(
  id: string,
  locationId: string,
  employmentStatus: Person['employmentStatus'],
): Person {
  return {
    id,
    employeeId: id,
    name: id,
    email: `${id}@example.com`,
    department: 'IT',
    jobTitle: 'Analyst',
    locationId,
    employmentStatus,
  };
}
