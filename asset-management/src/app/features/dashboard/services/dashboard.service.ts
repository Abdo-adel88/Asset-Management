import { Injectable, inject } from '@angular/core';
import { Observable, combineLatest, map } from 'rxjs';
import { Asset } from '../../assets/models/asset.model';
import { ASSET_DATA_SOURCE } from '../../assets/services/asset-data-source';
import { getAllAssets } from '../../assets/services/get-all-assets';
import { LocationsService } from '../../locations/services/locations.service';
import { Location } from '../../locations/models/location.model';
import {
  DashboardAttentionItem,
  DashboardDistributionItem,
  DashboardView,
} from '../models/dashboard.model';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly dataSource = inject(ASSET_DATA_SOURCE);
  private readonly locationsService = inject(LocationsService);

  getDashboard(referenceDate = new Date()): Observable<DashboardView> {
    return combineLatest([
      getAllAssets(this.dataSource, {
        search: '',
        filters: {
          categories: [],
          statuses: [],
          criticalities: [],
          locations: [],
          departments: [],
          conditions: [],
        },
        sortField: 'createdAt',
        sortOrder: 'desc',
        page: 1,
        pageSize: 1000,
      }),
      this.locationsService.getLocations(),
    ]).pipe(map(([assets, locations]) => this.buildView(assets, locations, referenceDate)));
  }

  private buildView(assets: Asset[], locations: Location[], referenceDate: Date): DashboardView {
    const total = assets.length;
    const inUse = assets.filter((asset) => asset.status === 'assigned').length;
    const attention = this.buildAttention(assets, referenceDate);

    return {
      assets,
      overview: {
        total,
        inUse,
        available: assets.filter((asset) => asset.status === 'available').length,
        maintenance: assets.filter((asset) => asset.status === 'maintenance').length,
        outOfService: assets.filter(
          (asset) => asset.status === 'lost' || asset.status === 'retired',
        ).length,
      },
      attention,
      utilization: {
        inUse,
        total,
        percentage: total === 0 ? 0 : Math.round((inUse / total) * 100),
      },
      distribution: {
        locations: this.buildLocationDistribution(assets, locations, total),
        categories: this.buildDistribution(assets, 'category', total),
        departments: this.buildDistribution(assets, 'department', total),
      },
    };
  }

  private buildAttention(assets: Asset[], referenceDate: Date): DashboardAttentionItem[] {
    const today = new Date(referenceDate);
    today.setHours(0, 0, 0, 0);
    const warrantyLimit = new Date(today);
    warrantyLimit.setDate(warrantyLimit.getDate() + 90);

    return assets
      .map((asset) => {
        if (asset.status === 'lost') {
          return this.attention(asset, 'lost', 'danger', 'dashboard.attentionLost');
        }
        if (asset.status === 'maintenance') {
          return this.attention(asset, 'maintenance', 'warning', 'dashboard.attentionMaintenance');
        }
        if (asset.condition === 'damaged') {
          return this.attention(asset, 'damaged', 'danger', 'dashboard.attentionDamaged');
        }
        if (asset.warrantyExpiry) {
          const expiry = new Date(`${asset.warrantyExpiry}T00:00:00`);
          if (expiry >= today && expiry <= warrantyLimit) {
            const todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
            const expiryUtc = Date.UTC(expiry.getFullYear(), expiry.getMonth(), expiry.getDate());
            const days = (expiryUtc - todayUtc) / 86_400_000;
            return this.attention(asset, 'warranty', 'warning', 'dashboard.attentionWarranty', {
              days,
            });
          }
        }
        if (asset.status === 'available' && !asset.assignedTo) {
          return this.attention(asset, 'unassigned', 'info', 'dashboard.attentionUnassigned');
        }
        return null;
      })
      .filter((item): item is DashboardAttentionItem => item !== null)
      .sort((a, b) => {
        const rank = { lost: 1, maintenance: 2, damaged: 3, warranty: 4, unassigned: 5 };
        return rank[a.reason] - rank[b.reason];
      });
  }

  private attention(
    asset: Asset,
    reason: DashboardAttentionItem['reason'],
    severity: DashboardAttentionItem['severity'],
    contextKey: string,
    contextParams?: DashboardAttentionItem['contextParams'],
  ): DashboardAttentionItem {
    return {
      id: `${asset.id}-${reason}`,
      assetId: asset.id,
      assetTag: asset.assetTag,
      assetName: asset.name,
      reason,
      severity,
      contextKey,
      contextParams,
    };
  }

  private buildDistribution(
    assets: Asset[],
    field: 'category' | 'department',
    total: number,
  ): DashboardDistributionItem[] {
    const counts = new Map<string, number>();
    for (const asset of assets) {
      const label = asset[field]?.trim();
      if (!label) continue;
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }

    return [...counts.entries()]
      .map(([label, count]) => ({
        label,
        count,
        share: total === 0 ? 0 : Math.round((count / total) * 100),
        filterValue: label,
      }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  }

  private buildLocationDistribution(
    assets: Asset[],
    locations: Location[],
    total: number,
  ): DashboardView['distribution']['locations'] {
    const counts = new Map<string, number>();
    for (const asset of assets) {
      counts.set(asset.locationId, (counts.get(asset.locationId) ?? 0) + 1);
    }

    const names = new Map(locations.map((location) => [location.id, location.name]));
    return [...counts.entries()]
      .map(([id, count]) => ({
        label: names.get(id) ?? id,
        count,
        share: total === 0 ? 0 : Math.round((count / total) * 100),
        filterValue: id,
      }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  }
}
