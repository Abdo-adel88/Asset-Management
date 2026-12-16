import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { Asset } from '../../models/asset.model';
import { ASSET_DATA_SOURCE } from '../../services/asset-data-source';
import { LocationsService } from '../../../locations/services/locations.service';
import { AssetForm } from './asset-form';

describe('AssetForm location catalog', () => {
  const locations = [
    { id: 'loc-cairo', name: 'Cairo' },
    { id: 'loc-alexandria', name: 'Alexandria' },
  ];
  const createAsset = vi.fn((asset: Omit<Asset, 'id' | 'createdAt' | 'updatedAt'>) =>
    of({
      ...asset,
      id: 'asset-new',
      createdAt: '2026-12-16',
      updatedAt: '2026-12-16',
    }),
  );

  beforeEach(() => {
    createAsset.mockClear();
    TestBed.configureTestingModule({
      providers: [
        AssetForm,
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: { get: () => null } } },
        },
        { provide: Router, useValue: { navigate: vi.fn() } },
        {
          provide: ASSET_DATA_SOURCE,
          useValue: {
            isAssetTagAvailable: () => of(true),
            createAsset,
          },
        },
        { provide: LocationsService, useValue: { getLocations: () => of(locations) } },
        { provide: TranslocoService, useValue: { translate: (key: string) => key } },
      ],
    });
  });

  it('submits the selected catalog ID with the asset', () => {
    const form = TestBed.inject(AssetForm);
    form.form.patchValue({
      name: 'Cairo laptop',
      assetTag: 'AST-NEW',
      manufacturer: 'Dell',
      serialNumber: 'SN-NEW',
      locationId: 'loc-alexandria',
      purchaseDate: '2025-01-01',
    });

    form.submit();

    expect(createAsset).toHaveBeenCalledWith(
      expect.objectContaining({ locationId: 'loc-alexandria' }),
    );
  });

  it('does not save when the location catalog is empty', () => {
    TestBed.overrideProvider(LocationsService, { useValue: { getLocations: () => of([]) } });
    const form = TestBed.inject(AssetForm);

    expect(form.locationCatalogEmpty()).toBe(true);
    expect(form.saveDisabled()).toBe(true);

    form.form.patchValue({
      name: 'Unlinked laptop',
      assetTag: 'AST-UNLINKED',
      manufacturer: 'Dell',
      serialNumber: 'SN-UNLINKED',
      purchaseDate: '2025-01-01',
    });

    form.submit();

    expect(createAsset).not.toHaveBeenCalled();
  });

  it('keeps the catalog load error visible and prevents saving unlinked assets', () => {
    TestBed.overrideProvider(LocationsService, {
      useValue: { getLocations: () => throwError(() => new Error('offline')) },
    });
    const form = TestBed.inject(AssetForm);

    expect(form.error()).toBe('assetForm.locationLoadError');
    form.form.patchValue({
      name: 'Unlinked laptop',
      assetTag: 'AST-UNLINKED',
      manufacturer: 'Dell',
      serialNumber: 'SN-UNLINKED',
      purchaseDate: '2025-01-01',
    });

    form.submit();

    expect(createAsset).not.toHaveBeenCalled();
    expect(form.error()).toBe('assetForm.locationLoadError');
  });
});
