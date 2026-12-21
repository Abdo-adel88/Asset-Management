import { CommonModule } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { TableModule } from 'primeng/table';
import { Asset, AssetStatus } from '../../../assets/models/asset.model';
import { LocaleService } from '../../../../core/locale.service';
import { DashboardView } from '../../../dashboard/models/dashboard.model';
import { DashboardService } from '../../../dashboard/services/dashboard.service';

type DistributionType = 'status' | 'category' | 'location' | 'department';
type FilterableDistributionType = Exclude<DistributionType, 'department'>;

const ASSET_STATUSES: AssetStatus[] = [
  'available',
  'assigned',
  'maintenance',
  'lost',
  'retired',
];

interface DistributionItem {
  label: string;
  filterValue: string;
  count: number;
  share: number;
}

@Component({
  standalone: true,
  selector: 'app-reports',
  imports: [CommonModule, RouterLink, TableModule, TranslocoPipe],
  templateUrl: './reports.html',
  styleUrl: './reports.scss',
})
export class Reports {
  private readonly dashboardService = inject(DashboardService);
  private readonly destroyRef = inject(DestroyRef);
  readonly locale = inject(LocaleService);
  readonly view = signal<DashboardView | null>(null);
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly search = signal('');
  readonly status = signal<AssetStatus | ''>('');
  readonly category = signal('');
  readonly location = signal('');
  readonly first = signal(0);
  readonly statuses = ASSET_STATUSES;
  readonly distributionTypes: DistributionType[] = [
    'status',
    'category',
    'location',
    'department',
  ];

  readonly assets = computed(() => this.view()?.assets ?? []);
  readonly filteredAssets = computed(() => {
    const query = this.search().trim().toLocaleLowerCase();
    return this.assets().filter((asset) => {
      const matchesSearch =
        !query ||
        [asset.name, asset.assetTag, asset.serialNumber, asset.assignedTo?.name ?? ''].some(
          (value) => value.toLocaleLowerCase().includes(query),
        );
      return (
        matchesSearch &&
        (!this.status() || asset.status === this.status()) &&
        (!this.category() || asset.category === this.category()) &&
        (!this.location() || asset.locationId === this.location())
      );
    });
  });
  readonly summary = computed(() => {
    const assets = this.filteredAssets();
    return {
      total: assets.length,
      assigned: assets.filter((asset) => asset.status === 'assigned').length,
      available: assets.filter((asset) => asset.status === 'available').length,
      maintenance: assets.filter((asset) => asset.status === 'maintenance').length,
      outOfService: assets.filter((asset) => asset.status === 'lost' || asset.status === 'retired')
        .length,
    };
  });
  readonly hasNoResults = computed(() => this.assets().length > 0 && this.filteredAssets().length === 0);

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(false);
    this.dashboardService
      .getDashboard()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (view) => {
          this.view.set(view);
          this.loading.set(false);
        },
        error: () => {
          this.error.set(true);
          this.loading.set(false);
        },
      });
  }

  setSearch(value: string): void {
    this.search.set(value);
    this.first.set(0);
  }

  setStatus(value: AssetStatus | ''): void {
    this.status.set(value);
    this.first.set(0);
  }

  setCategory(value: string): void {
    this.category.set(value);
    this.first.set(0);
  }

  setLocation(value: string): void {
    this.location.set(value);
    this.first.set(0);
  }

  clearFilters(): void {
    this.search.set('');
    this.status.set('');
    this.category.set('');
    this.location.set('');
    this.first.set(0);
  }

  selectBreakdown(type: FilterableDistributionType, value: string): void {
    if (type === 'status') this.setStatus(this.status() === value ? '' : (value as AssetStatus));
    if (type === 'category') this.setCategory(this.category() === value ? '' : value);
    if (type === 'location') this.setLocation(this.location() === value ? '' : value);
  }

  distribution(type: DistributionType): DistributionItem[] {
    const locationNames = new Map(
      (this.view()?.distribution.locations ?? []).map(({ filterValue, label }) => [
        filterValue,
        label,
      ]),
    );
    const counts = new Map<string, number>();

    for (const asset of this.filteredAssets()) {
      let value: string | undefined;
      if (type === 'status') value = asset.status;
      if (type === 'category') value = asset.category;
      if (type === 'location') value = asset.locationId;
      if (type === 'department') value = asset.department?.trim();
      if (value) counts.set(value, (counts.get(value) ?? 0) + 1);
    }

    const total = this.filteredAssets().length;
    return [...counts.entries()]
      .map(([filterValue, count]) => ({
        filterValue,
        label: type === 'location' ? (locationNames.get(filterValue) ?? filterValue) : filterValue,
        count,
        share: total ? Math.round((count / total) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  }

  distributionLabel(type: DistributionType, label: string): string {
    return type === 'status' ? `reports.status.${label}` : label;
  }

  categoryOptions(): string[] {
    return [...new Set(this.assets().map((asset) => asset.category))].sort();
  }

  locationOptions(): DistributionItem[] {
    const names = new Map(
      (this.view()?.distribution.locations ?? []).map(({ filterValue, label }) => [
        filterValue,
        label,
      ]),
    );
    return [...new Set(this.assets().map((asset) => asset.locationId))]
      .map((filterValue) => ({
        filterValue,
        label: names.get(filterValue) ?? filterValue,
        count: 0,
        share: 0,
      }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }

  assetLink(asset: Asset): string {
    return `/assets/${asset.id}`;
  }

  isEmpty(): boolean {
    return !this.loading() && !this.error() && this.assets().length === 0;
  }

  formatCount(value: number): string {
    return new Intl.NumberFormat(this.locale.locale()).format(value);
  }
}
