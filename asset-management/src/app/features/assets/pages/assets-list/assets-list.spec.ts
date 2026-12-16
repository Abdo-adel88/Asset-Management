import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { Asset } from '../../models/asset.model';
import { ASSET_DATA_SOURCE } from '../../services/asset-data-source';
import { LocationsService } from '../../../locations/services/locations.service';
import { LocaleService } from '../../../../core/locale.service';
import { AssetsList } from './assets-list';

describe('AssetsList location catalog', () => {
  const locations = [
    { id: 'loc-cairo', name: 'Cairo' },
    { id: 'loc-alexandria', name: 'Alexandria' },
  ];
  const asset: Asset = {
    id: 'asset-1',
    assetTag: 'AST-001',
    name: 'Cairo laptop',
    category: 'Laptop',
    manufacturer: 'Dell',
    serialNumber: 'SN-001',
    status: 'available',
    condition: 'good',
    criticality: 'medium',
    locationId: 'loc-cairo',
    purchaseDate: '2025-01-01',
    createdAt: '2025-01-01',
    updatedAt: '2025-01-01',
  };

  function createList(locationParams: string[]) {
    TestBed.configureTestingModule({
      providers: [
        AssetsList,
        {
          provide: ActivatedRoute,
          useValue: { queryParamMap: of(convertToParamMap({ location: locationParams })) },
        },
        { provide: Router, useValue: { navigate: vi.fn() } },
        {
          provide: ASSET_DATA_SOURCE,
          useValue: {
            getSummary: () =>
              of({ total: 1, available: 1, assigned: 0, maintenance: 0, retired: 0 }),
            getAssets: () => of({ items: [asset], total: 1, page: 1, pageSize: 10 }),
          },
        },
        { provide: LocationsService, useValue: { getLocations: () => of(locations) } },
        {
          provide: TranslocoService,
          useValue: { translate: (key: string) => key, langChanges$: of('en') },
        },
        { provide: LocaleService, useValue: { locale: () => 'en-US' } },
      ],
    });
    return TestBed.inject(AssetsList);
  }

  it('uses catalog names for filter options and asset rows', () => {
    const list = createList([]);

    expect(list.locationOptions).toEqual([
      { label: 'Cairo', value: 'loc-cairo' },
      { label: 'Alexandria', value: 'loc-alexandria' },
    ]);
    expect(list.locationName(asset.locationId)).toBe('Cairo');
  });

  it('resolves a legacy city-name query parameter to its stable ID', () => {
    const list = createList(['Cairo']);

    expect(list.filters().locations).toEqual(['loc-cairo']);
  });

  it('keeps repeated valid IDs, matches legacy names case-insensitively, and ignores unknown values', () => {
    const list = createList(['loc-alexandria', 'cAIRO', 'unknown', 'Cairo']);

    expect(list.filters().locations).toEqual(['loc-alexandria', 'loc-cairo']);
  });
});
