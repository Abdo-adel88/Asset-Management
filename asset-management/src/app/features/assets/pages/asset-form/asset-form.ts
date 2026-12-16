import { CommonModule } from '@angular/common';
import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { ASSET_DATA_SOURCE } from '../../services/asset-data-source';
import { Asset, AssetCondition, AssetCriticality, AssetStatus } from '../../models/asset.model';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { LocationsService } from '../../../locations/services/locations.service';
import { Location } from '../../../locations/models/location.model';

@Component({
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    ButtonModule,
    InputTextModule,
    SelectModule,
    TranslocoPipe,
  ],
  selector: 'app-asset-form',
  styleUrl: './asset-form.scss',
  templateUrl: './asset-form.html',
})
export class AssetForm {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly dataSource = inject(ASSET_DATA_SOURCE);
  private readonly locationsService = inject(LocationsService);
  private readonly transloco = inject(TranslocoService);

  readonly asset = input<Asset | null>(null);
  readonly dialogMode = input(false);
  readonly saved = output<Asset>();
  readonly cancelled = output<void>();

  readonly editingId = signal<string | undefined>(undefined);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly locations = signal<Location[]>([]);
  readonly locationsLoading = signal(true);
  readonly locationLoadFailed = signal(false);
  readonly locationCatalogEmpty = computed(
    () => !this.locationsLoading() && this.locations().length === 0,
  );
  readonly saveDisabled = computed(
    () => this.loading() || this.locationsLoading() || this.locations().length === 0,
  );

  readonly categories = [
    'Laptop',
    'Desktop',
    'Monitor',
    'Mobile',
    'Printer',
    'Server',
    'Network Device',
  ];
  readonly statuses: AssetStatus[] = ['available', 'assigned', 'maintenance', 'lost', 'retired'];
  readonly conditions: AssetCondition[] = ['new', 'good', 'fair', 'damaged'];
  readonly criticalities: AssetCriticality[] = ['critical', 'high', 'medium', 'low'];
  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required]],
    assetTag: ['', [Validators.required]],
    category: ['Laptop', [Validators.required]],
    manufacturer: ['', [Validators.required]],
    model: [''],
    serialNumber: ['', [Validators.required]],
    status: ['available' as AssetStatus, [Validators.required]],
    condition: ['good' as AssetCondition, [Validators.required]],
    criticality: ['medium' as AssetCriticality, [Validators.required]],
    locationId: ['', [Validators.required]],
    department: [''],
    purchaseDate: ['', [Validators.required]],
    purchaseCost: [null as number | null],
    warrantyExpiry: [''],
    description: [''],
  });

  constructor() {
    this.loadLocations();

    effect(() => {
      const asset = this.asset();
      if (asset) {
        this.editingId.set(asset.id);
        this.form.reset(asset);
      } else if (this.dialogMode()) {
        this.editingId.set(undefined);
        this.form.reset();
      }
    });

    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.editingId.set(id);
      this.loading.set(true);
      this.dataSource.getAsset(id).subscribe({
        next: (asset) => {
          if (asset) this.form.patchValue(asset);
          this.loading.set(false);
        },
        error: () => {
          this.error.set(this.transloco.translate('assetForm.loadError'));
          this.loading.set(false);
        },
      });
    }
  }

  submit(): void {
    if (this.locationsLoading() || this.locations().length === 0) {
      if (this.locationLoadFailed()) {
        this.error.set(this.transloco.translate('assetForm.locationLoadError'));
      }
      return;
    }

    this.error.set('');
    this.success.set('');

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set(this.transloco.translate('assetForm.requiredReview'));
      return;
    }

    const value = this.form.getRawValue();
    const purchaseDate = value.purchaseDate;
    if (purchaseDate && purchaseDate > new Date().toISOString().slice(0, 10)) {
      this.error.set(this.transloco.translate('assetForm.futurePurchase'));
      this.form.controls.purchaseDate.markAsTouched();
      return;
    }

    this.loading.set(true);
    const id = this.editingId();

    this.dataSource.isAssetTagAvailable(value.assetTag, id).subscribe((available) => {
      if (!available) {
        this.loading.set(false);
        this.error.set(this.transloco.translate('assetForm.duplicateTag'));
        this.form.controls.assetTag.markAsTouched();
        return;
      }

      const normalizedValue = {
        ...value,
        purchaseCost: value.purchaseCost ?? undefined,
      };

      const result = id
        ? this.dataSource.updateAsset(id, normalizedValue)
        : this.dataSource.createAsset(
            normalizedValue as Omit<Asset, 'id' | 'createdAt' | 'updatedAt'>,
          );

      result.subscribe({
        next: (asset) => {
          this.loading.set(false);
          this.success.set(
            this.transloco.translate(id ? 'assetForm.updated' : 'assetForm.created'),
          );
          this.form.markAsPristine();
          this.form.markAsUntouched();
          this.saved.emit(asset);
          if (!this.dialogMode()) {
            setTimeout(() => this.router.navigate(['/assets', asset.id]), 350);
          }
        },
        error: (saveError: Error) => {
          this.loading.set(false);
          this.error.set(saveError.message || this.transloco.translate('assetForm.saveError'));
        },
      });
    });
  }

  categoryLabel(category: string): string {
    const keyMap: Record<string, string> = {
      Laptop: 'Laptop',
      Desktop: 'Desktop',
      Monitor: 'Monitor',
      Mobile: 'Mobile',
      Printer: 'Printer',
      Server: 'Server',
      'Network Device': 'Network',
    };
    return this.transloco.translate(`assets.category${keyMap[category] ?? category}`);
  }

  statusLabel(status: AssetStatus): string {
    return this.transloco.translate(
      `assets.status${status.charAt(0).toUpperCase()}${status.slice(1)}`,
    );
  }

  conditionLabel(condition: AssetCondition): string {
    return this.transloco.translate(
      `assets.condition${condition.charAt(0).toUpperCase()}${condition.slice(1)}`,
    );
  }

  criticalityLabel(criticality: AssetCriticality): string {
    return this.transloco.translate(
      `assets.criticality${criticality.charAt(0).toUpperCase()}${criticality.slice(1)}`,
    );
  }

  fieldInvalid(name: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[name];
    return control.invalid && (control.dirty || control.touched);
  }

  private loadLocations(): void {
    this.locationsService.getLocations().subscribe({
      next: (locations) => {
        this.locations.set(locations);
        this.locationsLoading.set(false);
      },
      error: () => {
        this.locations.set([]);
        this.locationLoadFailed.set(true);
        this.locationsLoading.set(false);
        this.error.set(this.transloco.translate('assetForm.locationLoadError'));
      },
    });
  }
}
