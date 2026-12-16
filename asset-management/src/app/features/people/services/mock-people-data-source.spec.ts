import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { MockPeopleDataSource } from './mock-people-data-source';
import { Person } from '../models/person.model';

describe('MockPeopleDataSource', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [MockPeopleDataSource],
    });
  });

  it('seed records preserve asset relationship IDs and include unassigned employees', async () => {
    const source = TestBed.inject(MockPeopleDataSource);
    const people = await firstValueFrom(source.getPeople());

    expect(people.map((person) => person.id)).toEqual(
      expect.arrayContaining(['emp-1', 'emp-2', 'emp-3']),
    );
    expect(people.map(({ id, locationId }) => [id, locationId])).toEqual([
      ['emp-1', 'loc-cairo'],
      ['emp-2', 'loc-cairo'],
      ['emp-3', 'loc-alexandria'],
      ['emp-4', 'loc-cairo'],
      ['emp-5', 'loc-alexandria'],
    ]);
    expect(people.filter((person) => person.employmentStatus === 'active').length).toBeGreaterThanOrEqual(5);
  });

  it('checks employee IDs and emails independently without conflating stable IDs', async () => {
    const source = TestBed.inject(MockPeopleDataSource);

    expect(await firstValueFrom(source.isIdentityAvailable('EMP-001', 'new@example.com')))
      .toBe(false);
    expect(await firstValueFrom(source.isIdentityAvailable('EMP-006', 'AHMED.HASSAN@EXAMPLE.COM')))
      .toBe(false);
    expect(await firstValueFrom(source.isIdentityAvailable('emp-1', 'new@example.com')))
      .toBe(true);
  });

  it('checks employee identity case-insensitively and excludes the supplied person', async () => {
    const source = TestBed.inject(MockPeopleDataSource);

    expect(await firstValueFrom(source.isIdentityAvailable(' EMP-001 ', 'AHMED@EXAMPLE.COM', 'emp-1')))
      .toBe(true);
    expect(await firstValueFrom(source.isIdentityAvailable('EMP-002', 'new@example.com')))
      .toBe(false);
  });

  it('creates and updates people with deterministic IDs without mutating inputs', async () => {
    const source = TestBed.inject(MockPeopleDataSource);
    const input: Omit<Person, 'id'> = {
      employeeId: 'EMP-006',
      name: 'New Employee',
      email: 'new.employee@example.com',
      department: 'Finance',
      jobTitle: 'Analyst',
      locationId: 'loc-cairo',
      employmentStatus: 'active',
    };

    const snapshot = { ...input };
    const created = await firstValueFrom(source.createPerson(input));
    expect(created.id).toBe('person-1');
    expect(input).toEqual(snapshot);

    const changes = { name: 'Updated Employee' };
    const changeSnapshot = { ...changes };
    const updated = await firstValueFrom(source.updatePerson(created.id, changes));
    expect(updated.name).toBe('Updated Employee');
    expect(changes).toEqual(changeSnapshot);
  });

  it('returns clones and reports missing people', async () => {
    const source = TestBed.inject(MockPeopleDataSource);
    const people = await firstValueFrom(source.getPeople());
    people[0].name = 'Mutated';

    expect((await firstValueFrom(source.getPerson('emp-1')))?.name).not.toBe('Mutated');
    await expect(firstValueFrom(source.getPerson('missing'))).resolves.toBeUndefined();
    await expect(firstValueFrom(source.updatePerson('missing', { name: 'Nobody' })))
      .rejects.toThrow('Person not found');
  });
});
