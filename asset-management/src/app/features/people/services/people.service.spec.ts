import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { ActivityLogService } from '../../../core/activity-log.service';
import { Asset, AssetQuery } from '../../assets/models/asset.model';
import { ASSET_DATA_SOURCE, AssetDataSource } from '../../assets/services/asset-data-source';
import { MockAssetDataSource } from '../../assets/services/mock-asset-data-source';
import { PeopleQuery, Person } from '../models/person.model';
import { PEOPLE_DATA_SOURCE, PeopleDataSource } from './people-data-source';
import { MockPeopleDataSource } from './mock-people-data-source';
import { PeopleService } from './people.service';

const emptyQuery: PeopleQuery = {
  search: '',
  departments: [],
  locations: [],
  employmentStatuses: [],
  hasAssignedAssets: 'all',
};

describe('PeopleService', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        MockPeopleDataSource,
        MockAssetDataSource,
        PeopleService,
        { provide: PEOPLE_DATA_SOURCE, useExisting: MockPeopleDataSource },
        { provide: ASSET_DATA_SOURCE, useExisting: MockAssetDataSource },
      ],
    });
  });

  it('builds global summary and filtered directory rows from assignedTo.id joins', async () => {
    const peopleSource = TestBed.inject(MockPeopleDataSource);
    const assetSource = TestBed.inject(MockAssetDataSource);
    const service = TestBed.inject(PeopleService);

    const allPeople = await firstValueFrom(peopleSource.getPeople());
    const assets = (await firstValueFrom(assetSource.getAssets({
      search: '',
      filters: { categories: [], statuses: [], criticalities: [], locations: [], departments: [], conditions: [] },
      sortField: 'createdAt',
      sortOrder: 'asc',
      page: 1,
      pageSize: 1000,
    }))).items;

    const directory = await firstValueFrom(service.getDirectory(emptyQuery));
    expect(directory.summary.total).toBe(allPeople.length);
    expect(directory.summary.withAssignedAssets).toBe(
      allPeople.filter((person) => assets.some((asset) => asset.assignedTo?.id === person.id)).length,
    );
    expect(directory.summary.withoutAssignedAssets).toBe(
      allPeople.length - directory.summary.withAssignedAssets,
    );
    expect(directory.summary.total).toBe(directory.people.length);

    const ahmed = directory.people.find((person) => person.id === 'emp-1');
    expect(ahmed?.assignedAssetsCount).toBe(1);
    expect(ahmed?.recordedAssetValue).toBe(3200);
  });

  it('excludes missing purchaseCost, marks partial values, and joins no asset by name', async () => {
    TestBed.resetTestingModule();
    const people: Person[] = [{
      id: 'emp-a', employeeId: 'EMP-A', name: 'Taylor One', email: 'taylor@example.com',
      department: 'IT', jobTitle: 'Analyst', locationId: 'loc-cairo', employmentStatus: 'active',
    }];
    const assets: Asset[] = [{
      id: 'asset-a', assetTag: 'A-1', name: 'Laptop', category: 'Laptop', manufacturer: 'Dell',
      serialNumber: 'S-1', status: 'assigned', condition: 'good', criticality: 'high',
      assignedTo: { id: 'emp-a', name: 'Different Display Name' },
      locationId: 'loc-cairo', purchaseDate: '2025-01-01', createdAt: '2025-01-01', updatedAt: '2025-01-01',
    }, {
      id: 'asset-b', assetTag: 'A-2', name: 'Monitor', category: 'Monitor', manufacturer: 'Dell',
      serialNumber: 'S-2', status: 'assigned', condition: 'good', criticality: 'medium',
      assignedTo: { id: 'emp-a', name: 'Taylor One' }, purchaseCost: 500,
      locationId: 'loc-cairo', purchaseDate: '2025-01-01', createdAt: '2025-01-01', updatedAt: '2025-01-01',
    }];
    configureCustomSources(people, assets);
    const directory = await firstValueFrom(TestBed.inject(PeopleService).getDirectory(emptyQuery));

    expect(directory.people[0].assignedAssetsCount).toBe(2);
    expect(directory.people[0].recordedAssetValue).toBe(500);
    expect(directory.people[0].hasPartialAssetValue).toBe(true);
  });

  it('trims and lowercases search across name, employee ID, and email', async () => {
    const service = TestBed.inject(PeopleService);
    expect((await firstValueFrom(service.getDirectory({ ...emptyQuery, search: '  AHMED  ' }))).people
      .map((person) => person.id)).toEqual(['emp-1']);
    expect((await firstValueFrom(service.getDirectory({ ...emptyQuery, search: 'EMP-002' }))).people
      .map((person) => person.id)).toEqual(['emp-2']);
    expect((await firstValueFrom(service.getDirectory({ ...emptyQuery, search: 'omar.khaled@' }))).people
      .map((person) => person.id)).toEqual(['emp-3']);
  });

  it('combines filter groups with AND and selections within a group with OR', async () => {
    const service = TestBed.inject(PeopleService);
    const query: PeopleQuery = {
      search: '',
      departments: ['IT', 'HR'],
      locations: ['loc-cairo'],
      employmentStatuses: ['active'],
      hasAssignedAssets: 'yes',
    };
    const directory = await firstValueFrom(service.getDirectory(query));
    expect(directory.people.map((person) => person.id).sort()).toEqual(['emp-1', 'emp-2']);
    expect(directory.summary.total).toBe(5);

    const noAssets = await firstValueFrom(service.getDirectory({
      ...emptyQuery, hasAssignedAssets: 'no',
    }));
    expect(noAssets.people.map((person) => person.id)).toEqual(
      expect.arrayContaining(['emp-4', 'emp-5']),
    );

    const alexandria = await firstValueFrom(service.getDirectory({
      ...emptyQuery,
      locations: ['loc-alexandria'],
    }));
    expect(alexandria.people.map((person) => person.id)).toEqual(['emp-3', 'emp-5']);
  });

  it('returns details with associated assets and undefined for unknown IDs', async () => {
    const service = TestBed.inject(PeopleService);
    const details = await firstValueFrom(service.getPersonDetails('emp-1'));
    expect(details?.assignedAssetsCount).toBe(1);
    expect(details?.assets.map((asset) => asset.id)).toEqual(['asset-1']);
    await expect(firstValueFrom(service.getPersonDetails('missing'))).resolves.toBeUndefined();
  });

  it('counts and returns assigned assets found on later pages', async () => {
    TestBed.resetTestingModule();
    const person: Person = {
      id: 'emp-late', employeeId: 'EMP-LATE', name: 'Late Asset Owner',
      email: 'late@example.com', department: 'IT', jobTitle: 'Analyst',
      locationId: 'loc-cairo', employmentStatus: 'active',
    };
    const firstPage = Array.from({ length: 1000 }, (_, index) => ({
      ...makeAssignedAsset(`asset-${index}`, 'another-person'),
    }));
    const secondPage = [makeAssignedAsset('asset-late', person.id)];
    configureCustomSources([person], firstPage, [firstPage, secondPage]);

    const service = TestBed.inject(PeopleService);
    const directory = await firstValueFrom(service.getDirectory(emptyQuery));
    const details = await firstValueFrom(service.getPersonDetails(person.id));

    expect(directory.people[0].assignedAssetsCount).toBe(1);
    expect(details?.assignedAssetsCount).toBe(1);
    expect(details?.assets.map((asset) => asset.id)).toEqual(['asset-late']);
  });

  it('returns explicit duplicate identity errors and never creates duplicates', async () => {
    const service = TestBed.inject(PeopleService);
    const before = sessionEvents().length;
    await expect(firstValueFrom(service.createPerson({
      employeeId: 'EMP-001', name: 'Duplicate', email: 'duplicate@example.com',
      department: 'IT', jobTitle: 'Analyst', locationId: 'loc-cairo', employmentStatus: 'active',
    }))).rejects.toThrow('Employee ID or email already exists');
    expect(sessionEvents()).toHaveLength(before);
  });

  it('records a successful person create but not a rejected duplicate identity', async () => {
    const service = TestBed.inject(PeopleService);
    const person = {
      employeeId: 'EMP-NEW',
      name: 'New Person',
      email: 'new.person@example.com',
      department: 'IT',
      jobTitle: 'Analyst',
      locationId: 'loc-cairo',
      employmentStatus: 'active' as const,
    };
    const before = sessionEvents().length;

    const created = await firstValueFrom(service.createPerson(person));
    expect(sessionEvents()).toHaveLength(before + 1);
    expect(sessionEvents()[0]).toMatchObject({
      entityType: 'person',
      entityId: created.id,
      entityName: person.name,
      action: 'created',
      isSample: false,
    });

    await expect(firstValueFrom(service.createPerson(person))).rejects.toThrow(
      'Employee ID or email already exists',
    );
    expect(sessionEvents()).toHaveLength(before + 1);
  });

  it('records changed person fields only after a successful update', async () => {
    const service = TestBed.inject(PeopleService);
    const before = sessionEvents().length;

    const updated = await firstValueFrom(service.updatePerson('emp-1', {
      employeeId: 'EMP-001-UPDATED',
      name: 'Ahmed Updated',
      department: 'Operations',
    }));

    expect(sessionEvents()).toHaveLength(before + 1);
    expect(sessionEvents()[0]).toMatchObject({
      entityType: 'person',
      entityId: updated.id,
      entityName: updated.name,
      action: 'updated',
      changedFields: ['name', 'department'],
      isSample: false,
    });
  });

  it('records one person update and no asset update when synchronizing a changed name', async () => {
    const service = TestBed.inject(PeopleService);
    const before = sessionEvents().length;

    await firstValueFrom(service.updatePerson('emp-1', { name: 'Ahmed Updated' }));

    expect(sessionEvents()).toHaveLength(before + 1);
    expect(sessionEvents().map((event) => event.entityType)).toEqual(['person']);
  });

  it('does not record a duplicate-identity update failure', async () => {
    const service = TestBed.inject(PeopleService);
    const before = sessionEvents().length;

    await expect(firstValueFrom(service.updatePerson('emp-1', {
      employeeId: 'EMP-002',
    }))).rejects.toThrow('Employee ID or email already exists');
    expect(sessionEvents()).toHaveLength(before);
  });

  it('updates identity, synchronizes changed names, and skips synchronization for unchanged names', async () => {
    const service = TestBed.inject(PeopleService);
    const assetSource = TestBed.inject(MockAssetDataSource);
    const syncName = vi.spyOn(assetSource, 'updateAssignedPersonName');
    const updated = await firstValueFrom(service.updatePerson('emp-1', { name: 'Ahmed Updated' }));
    expect(updated.name).toBe('Ahmed Updated');

    expect(syncName).toHaveBeenCalledWith('emp-1', 'Ahmed Updated');
    expect((await firstValueFrom(assetSource.getAsset('asset-1')))?.assignedTo?.name)
      .toBe('Ahmed Updated');

    await expect(firstValueFrom(service.updatePerson('emp-1', { name: '  Ahmed Updated  ' })))
      .resolves.toMatchObject({ name: 'Ahmed Updated' });
    expect(syncName).toHaveBeenCalledTimes(1);
  });

  it('excludes the edited ID from uniqueness checks', async () => {
    const service = TestBed.inject(PeopleService);
    await expect(firstValueFrom(service.updatePerson('emp-1', {
      employeeId: ' EMP-001 ', email: ' AHMED.HASSAN@EXAMPLE.COM ',
    }))).resolves.toMatchObject({ id: 'emp-1' });
  });

  it('propagates name synchronization failures and does not persist the person', async () => {
    TestBed.resetTestingModule();
    const people: Person[] = [{
      id: 'emp-a', employeeId: 'EMP-A', name: 'Before Name', email: 'before@example.com',
      department: 'IT', jobTitle: 'Analyst', locationId: 'loc-cairo', employmentStatus: 'active',
    }];
    const peopleSource = {
      getPeople: () => of(people),
      getPerson: (id: string) => of(people.find((person) => person.id === id)),
      createPerson: () => of(people[0]),
      updatePerson: vi.fn(() => of({ ...people[0], name: 'After Name' })),
      isIdentityAvailable: () => of(true),
    } as PeopleDataSource;
    const assetSource = {
      getAssets: () => of({ items: [], total: 0, page: 1, pageSize: 1000 }),
      updateAssignedPersonName: () => throwError(() => new Error('asset sync failed')),
    } as Partial<AssetDataSource>;

    TestBed.configureTestingModule({
      providers: [
        PeopleService,
        { provide: PEOPLE_DATA_SOURCE, useValue: peopleSource },
        { provide: ASSET_DATA_SOURCE, useValue: assetSource },
      ],
    });

    const before = sessionEvents().length;
    await expect(firstValueFrom(TestBed.inject(PeopleService).updatePerson('emp-a', { name: 'After Name' })))
      .rejects.toThrow('asset sync failed');
    expect(peopleSource.updatePerson).not.toHaveBeenCalled();
    expect(sessionEvents()).toHaveLength(before);
  });
});

function configureCustomSources(people: Person[], assets: Asset[], pages?: Asset[][]): void {
  const peopleSource = {
    getPeople: () => of(people),
    getPerson: (id: string) => of(people.find((person) => person.id === id)),
    createPerson: () => of(people[0]),
    updatePerson: (_id: string, changes: Partial<Person>) => of({ ...people[0], ...changes }),
    isIdentityAvailable: () => of(true),
  } as PeopleDataSource;
  const assetSource = {
    getAssets: (query: AssetQuery) => of({
      items: pages?.[query.page - 1] ?? assets,
      total: pages?.reduce((total, page) => total + page.length, 0) ?? assets.length,
      page: query.page,
      pageSize: 1000,
    }),
  } as Partial<AssetDataSource>;
  TestBed.configureTestingModule({
    providers: [
      PeopleService,
      { provide: PEOPLE_DATA_SOURCE, useValue: peopleSource },
      { provide: ASSET_DATA_SOURCE, useValue: assetSource },
    ],
  });
}

function makeAssignedAsset(id: string, personId: string): Asset {
  return {
    id,
    assetTag: id,
    name: id,
    category: 'Laptop',
    manufacturer: 'Test',
    serialNumber: id,
    status: 'assigned',
    condition: 'good',
    criticality: 'low',
    assignedTo: { id: personId, name: personId },
    locationId: 'loc-cairo',
    purchaseDate: '2025-01-01',
    createdAt: '2025-01-01',
    updatedAt: '2025-01-01',
  };
}

function sessionEvents() {
  return TestBed.inject(ActivityLogService).events().filter((event) => !event.isSample);
}
