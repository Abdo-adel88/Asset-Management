import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { MockLocationDataSource } from './mock-location-data-source';

describe('MockLocationDataSource', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [MockLocationDataSource],
    });
  });

  it('starts with the three seeded locations', async () => {
    const source = TestBed.inject(MockLocationDataSource);
    const locations = await firstValueFrom(source.getLocations());

    expect(locations).toEqual([
      { id: 'loc-cairo', name: 'Cairo' },
      { id: 'loc-alexandria', name: 'Alexandria' },
      { id: 'loc-new-cairo', name: 'New Cairo' },
    ]);
  });

  it('returns clones instead of exposing catalog records', async () => {
    const source = TestBed.inject(MockLocationDataSource);
    const locations = await firstValueFrom(source.getLocations());
    locations[0].name = 'Mutated';

    const fresh = await firstValueFrom(source.getLocations());
    expect(fresh[0].name).toBe('Cairo');
  });

  it('creates, updates, and deletes locations with incrementing IDs', async () => {
    const source = TestBed.inject(MockLocationDataSource);

    const created = await firstValueFrom(source.createLocation('Giza'));
    expect(created).toEqual({ id: 'loc-1', name: 'Giza' });

    const updated = await firstValueFrom(source.updateLocation(created.id, '  October  '));
    expect(updated).toEqual({ id: 'loc-1', name: 'October' });

    let emitted = false;
    let completed = false;
    source.deleteLocation(created.id).subscribe({
      next: () => (emitted = true),
      complete: () => (completed = true),
    });

    expect(emitted).toBe(false);
    expect(completed).toBe(true);
    const locations = await firstValueFrom(source.getLocations());
    expect(locations.find((location) => location.id === created.id)).toBeUndefined();
  });

  it('rejects duplicate names after trim and case normalization', async () => {
    const source = TestBed.inject(MockLocationDataSource);

    expect(await firstValueFrom(source.isNameAvailable('  cAiRo  '))).toBe(false);
    await expect(firstValueFrom(source.createLocation(' CAIRO '))).rejects.toThrow(
      'Location name already exists',
    );
    await expect(firstValueFrom(source.updateLocation('loc-alexandria', ' cairo ')))
      .rejects.toThrow('Location name already exists');
    expect(await firstValueFrom(source.isNameAvailable(' Alexandria ', 'loc-alexandria')))
      .toBe(true);
  });

  it('reports missing IDs for update and delete', async () => {
    const source = TestBed.inject(MockLocationDataSource);

    await expect(firstValueFrom(source.updateLocation('missing', 'New Name')))
      .rejects.toThrow('Location not found');
    await expect(firstValueFrom(source.deleteLocation('missing')))
      .rejects.toThrow('Location not found');
  });
});
