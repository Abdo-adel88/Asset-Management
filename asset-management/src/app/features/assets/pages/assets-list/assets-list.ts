import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { PaginatorModule, PaginatorState } from 'primeng/paginator';
import { SelectModule } from 'primeng/select';
import { MultiSelectModule } from 'primeng/multiselect';
import { TagModule } from 'primeng/tag';
import { TableModule } from 'primeng/table';
import { DialogModule } from 'primeng/dialog';
import { AssetForm } from '../asset-form/asset-form';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { LocaleService } from '../../../../core/locale.service';
import { ASSET_DATA_SOURCE } from '../../services/asset-data-source';
import {
  Asset,
  AssetCondition,
  AssetCriticality,
  AssetFilters,
  AssetStatus,
  AssetSummary,
} from '../../models/asset.model';
import { LocationsService } from '../../../locations/services/locations.service';
import { Location } from '../../../locations/models/location.model';

@Component({
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    ButtonModule,
    InputTextModule,
    PaginatorModule,
    SelectModule,
    MultiSelectModule,
    TagModule,
    TableModule,
    DialogModule,
    AssetForm,
    TranslocoPipe,
  ],
  selector: 'app-assets-list',
  styleUrl: './assets-list.scss',
  templateUrl: './assets-list.html',
})
export class AssetsList {
  private readonly dataSource = inject(ASSET_DATA_SOURCE);
  private readonly locationsService = inject(LocationsService);
  private readonly transloco = inject(TranslocoService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly locale = inject(LocaleService);

  readonly summary = signal<AssetSummary>({
    total: 0,
    available: 0,
    assigned: 0,
    maintenance: 0,
    retired: 0,
  });
  readonly assets = signal<Asset[]>([]);
  readonly locations = signal<Location[]>([]);
  readonly total = signal(0);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly search = signal('');
  readonly page = signal(1);
  readonly pageSize = signal(10);
  readonly sortField = signal<
    'name' | 'purchaseDate' | 'warrantyExpiry' | 'criticality' | 'createdAt'
  >('createdAt');
  readonly sortOrder = signal<'asc' | 'desc'>('desc');
  readonly filters = signal<AssetFilters>(this.emptyFilters());
  readonly dialogVisible = signal(false);
  readonly dialogAsset = signal<Asset | null>(null);

  readonly activeFilterCount = computed(() => {
    const value = this.filters();
    return (
      value.categories.length +
      value.statuses.length +
      value.criticalities.length +
      value.locations.length +
      value.departments.length +
      value.conditions.length
    );
  });

  readonly categoryOptions: Array<{ label: string; value: string }> = [];
  readonly statusOptions: Array<{ label: string; value: AssetStatus }> = [];
  readonly criticalityOptions: Array<{ label: string; value: AssetCriticality }> = [];
  readonly locationOptions: Array<{ label: string; value: string }> = [];
  readonly departmentOptions: Array<{ label: string; value: string }> = [];
  readonly conditionOptions: Array<{ label: string; value: AssetCondition }> = [];
  readonly sortOptions: Array<{ label: string; value: string }> = [];

  private readonly categoryValues = [
    'Laptop',
    'Desktop',
    'Monitor',
    'Mobile',
    'Printer',
    'Server',
    'Network Device',
  ];
  private readonly statusValues: AssetStatus[] = [
    'available',
    'assigned',
    'maintenance',
    'lost',
    'retired',
  ];
  private readonly criticalityValues: AssetCriticality[] = ['critical', 'high', 'medium', 'low'];
  private locationsLoaded = false;
  private queryParamsLoaded = false;
  private pendingLocationValues: string[] = [];
  private readonly departmentValues = ['IT', 'HR', 'Finance', 'Marketing', 'Operations'];
  private readonly conditionValues: AssetCondition[] = ['new', 'good', 'fair', 'damaged'];

  constructor() {
    this.buildTranslatedOptions();
    this.transloco.langChanges$.subscribe(() => this.buildTranslatedOptions());
    setTimeout(() => this.buildTranslatedOptions(), 0);
    this.loadSummary();
    this.locationsService.getLocations().subscribe({
      next: (locations) => {
        this.locations.set(locations);
        this.locationOptions.splice(
          0,
          this.locationOptions.length,
          ...locations.map((location) => ({ label: location.name, value: location.id })),
        );
        this.locationsLoaded = true;
        this.applyLocationFilters();
      },
      error: () => {
        this.locations.set([]);
        this.locationOptions.splice(0, this.locationOptions.length);
        this.locationsLoaded = true;
        this.applyLocationFilters();
      },
    });
    this.route.queryParamMap.subscribe((params) => {
      const statuses = params.getAll('status');
      const categories = params.getAll('category');
      this.pendingLocationValues = params.getAll('location');
      const departments = params.getAll('department');

      this.filters.update((value) => ({
        ...value,
        statuses: statuses.flatMap((value) =>
          value.split(',').filter((status): status is AssetStatus =>
            this.statusValues.includes(status as AssetStatus),
          ),
        ),
        categories,
        locations: this.locationsLoaded ? this.resolveLocationIds(this.pendingLocationValues) : [],
        departments,
      }));

      if (params.get('add') === 'true') {
        this.dialogAsset.set(null);
        this.dialogVisible.set(true);
      }

      this.page.set(1);
      this.queryParamsLoaded = true;
      if (this.locationsLoaded) this.loadAssets();
    });
  }

  openCreateDialog(): void {
    this.dialogAsset.set(null);
    this.dialogVisible.set(true);
  }

  openEditDialog(asset: Asset): void {
    this.dialogAsset.set(asset);
    this.dialogVisible.set(true);
  }

  onDialogVisibleChange(visible: boolean): void {
    this.dialogVisible.set(visible);
  }

  onAssetSaved(): void {
    this.dialogVisible.set(false);
    this.dialogAsset.set(null);
    this.loadSummary();
    this.loadAssets();
  }

  onSearch(value: string): void {
    this.search.set(value);
    this.page.set(1);
    this.loadAssets();
  }

  clearSearch(): void {
    this.search.set('');
    this.page.set(1);
    this.loadAssets();
  }

  onFilterChange(): void {
    this.page.set(1);
    this.loadAssets();
  }

  clearFilters(): void {
    this.filters.set(this.emptyFilters());
    this.search.set('');
    this.page.set(1);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {},
    }).then((navigated) => {
      if (!navigated) this.loadAssets();
    });
  }

  applyStatus(status: AssetStatus | null): void {
    this.filters.update((value) => ({ ...value, statuses: status ? [status] : [] }));
    this.page.set(1);
    this.loadAssets();
  }

  onSortFieldChange(
    value: 'name' | 'purchaseDate' | 'warrantyExpiry' | 'criticality' | 'createdAt',
  ): void {
    this.sortField.set(value);
    this.page.set(1);
    this.loadAssets();
  }

  toggleSortOrder(): void {
    this.sortOrder.update((value) => (value === 'asc' ? 'desc' : 'asc'));
    this.page.set(1);
    this.loadAssets();
  }

  onPageChange(event: PaginatorState): void {
    this.page.set((event.page ?? 0) + 1);
    if (event.rows) this.pageSize.set(event.rows);
    this.loadAssets();
  }

  statusLabel(status: AssetStatus): string {
    return this.transloco.translate(
      `assets.status${status.charAt(0).toUpperCase()}${status.slice(1)}`,
    );
  }

  criticalityLabel(criticality: AssetCriticality): string {
    return this.transloco.translate(
      `assets.criticality${criticality.charAt(0).toUpperCase()}${criticality.slice(1)}`,
    );
  }

  conditionLabel(condition: AssetCondition): string {
    return this.transloco.translate(
      `assets.condition${condition.charAt(0).toUpperCase()}${condition.slice(1)}`,
    );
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

  locationName(locationId: string): string {
    return this.locations().find((location) => location.id === locationId)?.name ?? locationId;
  }

  statusSeverity(status: AssetStatus): 'success' | 'info' | 'warn' | 'danger' | 'secondary' {
    if (status === 'available') return 'success';
    if (status === 'assigned') return 'info';
    if (status === 'maintenance') return 'warn';
    if (status === 'retired') return 'secondary';
    return 'danger';
  }

  retry(): void {
    this.loadSummary();
    this.loadAssets();
  }

  private loadSummary(): void {
    this.dataSource.getSummary().subscribe({ next: (summary) => this.summary.set(summary) });
  }

  private loadAssets(): void {
    this.loading.set(true);
    this.error.set('');

    this.dataSource
      .getAssets({
        search: this.search().trim(),
        filters: this.filters(),
        sortField: this.sortField(),
        sortOrder: this.sortOrder(),
        page: this.page(),
        pageSize: this.pageSize(),
      })
      .subscribe({
        next: (result) => {
          this.assets.set(result.items);
          this.total.set(result.total);
          this.loading.set(false);
        },
        error: () => {
          this.loading.set(false);
          this.error.set('Unable to load assets. Please try again.');
        },
      });
  }

  private buildTranslatedOptions(): void {
    this.categoryOptions.splice(
      0,
      this.categoryOptions.length,
      ...this.categoryValues.map((value) => {
        const keyMap: Record<string, string> = {
          Laptop: 'Laptop',
          Desktop: 'Desktop',
          Monitor: 'Monitor',
          Mobile: 'Mobile',
          Printer: 'Printer',
          Server: 'Server',
          'Network Device': 'Network',
        };
        return { label: this.transloco.translate(`assets.category${keyMap[value]}`), value };
      }),
    );
    this.statusOptions.splice(
      0,
      this.statusOptions.length,
      ...this.statusValues.map((value) => ({
        label: this.transloco.translate(
          `assets.status${value.charAt(0).toUpperCase()}${value.slice(1)}`,
        ),
        value,
      })),
    );
    this.criticalityOptions.splice(
      0,
      this.criticalityOptions.length,
      ...this.criticalityValues.map((value) => ({
        label: this.transloco.translate(
          `assets.criticality${value.charAt(0).toUpperCase()}${value.slice(1)}`,
        ),
        value,
      })),
    );
    this.departmentOptions.splice(
      0,
      this.departmentOptions.length,
      ...this.departmentValues.map((value) => ({ label: value, value })),
    );
    this.conditionOptions.splice(
      0,
      this.conditionOptions.length,
      ...this.conditionValues.map((value) => ({
        label: this.transloco.translate(
          `assets.condition${value.charAt(0).toUpperCase()}${value.slice(1)}`,
        ),
        value,
      })),
    );
    this.sortOptions.splice(
      0,
      this.sortOptions.length,
      { label: this.transloco.translate('assets.name'), value: 'name' },
      { label: this.transloco.translate('assets.purchaseDate'), value: 'purchaseDate' },
      { label: this.transloco.translate('assets.warrantyExpiry'), value: 'warrantyExpiry' },
      { label: this.transloco.translate('assets.criticality'), value: 'criticality' },
      { label: this.transloco.translate('assets.createdDate'), value: 'createdAt' },
    );
  }

  private emptyFilters(): AssetFilters {
    return {
      categories: [],
      statuses: [],
      criticalities: [],
      locations: [],
      departments: [],
      conditions: [],
    };
  }

  private applyLocationFilters(): void {
    if (!this.queryParamsLoaded) return;

    this.filters.update((value) => ({
      ...value,
      locations: this.resolveLocationIds(this.pendingLocationValues),
    }));
    this.loadAssets();
  }

  private resolveLocationIds(values: string[]): string[] {
    const locations = this.locations();
    const ids = new Set(locations.map((location) => location.id));
    return [
      ...new Set(
        values.flatMap((value) => {
          if (ids.has(value)) return [value];
          const match = locations.find(
            (location) => location.name.toLocaleLowerCase() === value.toLocaleLowerCase(),
          );
          return match ? [match.id] : [];
        }),
      ),
    ];
  }
}
