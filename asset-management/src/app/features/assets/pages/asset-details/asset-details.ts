import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { DialogModule } from 'primeng/dialog';
import { AssetForm } from '../asset-form/asset-form';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { ASSET_DATA_SOURCE } from '../../services/asset-data-source';
import { LocaleService } from '../../../../core/locale.service';
import { Asset } from '../../models/asset.model';
import { LocationsService } from '../../../locations/services/locations.service';
import { Location } from '../../../locations/models/location.model';

@Component({
  imports: [
    CommonModule,
    RouterLink,
    ButtonModule,
    TagModule,
    DialogModule,
    AssetForm,
    TranslocoPipe,
  ],
  selector: 'app-asset-details',
  styleUrl: './asset-details.scss',
  templateUrl: './asset-details.html',
})
export class AssetDetails {
  private readonly route = inject(ActivatedRoute);
  private readonly dataSource = inject(ASSET_DATA_SOURCE);
  private readonly locationsService = inject(LocationsService);
  private readonly transloco = inject(TranslocoService);
  readonly locale = inject(LocaleService);

  readonly asset = signal<Asset | undefined>(undefined);
  readonly locations = signal<Location[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly feedback = signal('');
  readonly dialogVisible = signal(false);

  constructor() {
    this.locationsService.getLocations().subscribe({
      next: (locations) => this.locations.set(locations),
      error: () => this.locations.set([]),
    });

    const id = this.route.snapshot.paramMap.get('id');
    if (id) this.load(id);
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

  statusLabel(status: Asset['status']): string {
    return this.transloco.translate(
      `assets.status${status.charAt(0).toUpperCase()}${status.slice(1)}`,
    );
  }

  criticalityLabel(criticality: Asset['criticality']): string {
    return this.transloco.translate(
      `assets.criticality${criticality.charAt(0).toUpperCase()}${criticality.slice(1)}`,
    );
  }

  conditionLabel(condition: Asset['condition']): string {
    return this.transloco.translate(
      `assets.condition${condition.charAt(0).toUpperCase()}${condition.slice(1)}`,
    );
  }

  locationName(locationId: string): string {
    return this.locations().find((location) => location.id === locationId)?.name ?? locationId;
  }

  statusSeverity(status: Asset['status']): 'success' | 'info' | 'warn' | 'danger' | 'secondary' {
    if (status === 'available') return 'success';
    if (status === 'assigned') return 'info';
    if (status === 'maintenance') return 'warn';
    if (status === 'retired') return 'secondary';
    return 'danger';
  }

  setStatus(status: 'available' | 'maintenance'): void {
    const current = this.asset();
    if (!current) return;

    this.dataSource
      .updateAsset(current.id, {
        status,
        condition:
          status === 'available' && current.condition === 'damaged' ? 'fair' : current.condition,
      })
      .subscribe({
        next: (asset) => {
          this.asset.set(asset);
          this.feedback.set(
            status === 'available'
              ? this.transloco.translate('details.markedAvailable')
              : this.transloco.translate('details.sentMaintenance'),
          );
        },
        error: () => this.feedback.set(this.transloco.translate('details.statusError')),
      });
  }

  openEditDialog(): void {
    this.dialogVisible.set(true);
  }

  onAssetSaved(asset: Asset): void {
    this.asset.set(asset);
    this.dialogVisible.set(false);
    this.feedback.set(this.transloco.translate('assetForm.updated'));
  }

  retry(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) this.load(id);
  }

  private load(id: string): void {
    this.loading.set(true);
    this.error.set('');
    this.dataSource.getAsset(id).subscribe({
      next: (asset) => {
        this.asset.set(asset);
        this.loading.set(false);
        if (!asset) this.error.set(this.transloco.translate('details.notFound'));
      },
      error: () => {
        this.loading.set(false);
        this.error.set(this.transloco.translate('details.loadError'));
      },
    });
  }
}
