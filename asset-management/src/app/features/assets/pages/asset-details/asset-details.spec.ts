import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { of } from 'rxjs';
import { Asset } from '../../models/asset.model';
import { ASSET_DATA_SOURCE } from '../../services/asset-data-source';
import { LocationsService } from '../../../locations/services/locations.service';
import { LocaleService } from '../../../../core/locale.service';
import { AssetDetails } from './asset-details';

describe('AssetDetails location catalog', () => {
  it('resolves the stored location ID to its display name', () => {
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
    TestBed.configureTestingModule({
      providers: [
        AssetDetails,
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: { get: () => 'asset-1' } } },
        },
        {
          provide: ASSET_DATA_SOURCE,
          useValue: { getAsset: () => of(asset) },
        },
        {
          provide: LocationsService,
          useValue: { getLocations: () => of([{ id: 'loc-cairo', name: 'Cairo' }]) },
        },
        { provide: TranslocoService, useValue: { translate: (key: string) => key } },
        { provide: LocaleService, useValue: { locale: () => 'en-US' } },
      ],
    });

    const details = TestBed.inject(AssetDetails);

    expect(details.locationName(details.asset()!.locationId)).toBe('Cairo');
  });
});
