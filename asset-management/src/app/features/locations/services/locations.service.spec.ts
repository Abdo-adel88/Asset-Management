import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { LOCATION_DATA_SOURCE } from './location-data-source';
import { MockLocationDataSource } from './mock-location-data-source';
import { LocationsService } from './locations.service';

describe('LocationsService', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        LocationsService,
        MockLocationDataSource,
        { provide: LOCATION_DATA_SOURCE, useExisting: MockLocationDataSource },
      ],
    });
  });

  it('trims names before creating and updating locations', async () => {
    const service = TestBed.inject(LocationsService);

    const created = await firstValueFrom(service.createLocation('  Giza  '));
    expect(created.name).toBe('Giza');

    const updated = await firstValueFrom(service.updateLocation(created.id, '  October  '));
    expect(updated.name).toBe('October');
  });

  it('rejects duplicate names without mutating the source', async () => {
    const service = TestBed.inject(LocationsService);
    const source = TestBed.inject(MockLocationDataSource);
    const before = await firstValueFrom(source.getLocations());

    await expect(firstValueFrom(service.createLocation('  cairo  ')))
      .rejects.toThrow('Location name already exists');
    await expect(firstValueFrom(service.updateLocation('loc-alexandria', ' NEW CAIRO ')))
      .rejects.toThrow('Location name already exists');

    expect(await firstValueFrom(source.getLocations())).toEqual(before);
  });

  it('rejects empty normalized names', async () => {
    const service = TestBed.inject(LocationsService);

    await expect(firstValueFrom(service.createLocation('   ')))
      .rejects.toThrow('Location name is required');
    await expect(firstValueFrom(service.updateLocation('loc-cairo', '\t')))
      .rejects.toThrow('Location name is required');
  });
});
