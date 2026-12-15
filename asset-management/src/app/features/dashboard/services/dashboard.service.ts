import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { Asset } from '../../assets/models/asset.model';
import { ASSET_DATA_SOURCE } from '../../assets/services/asset-data-source';
import {
  DashboardAttentionItem,
  DashboardDistributionItem,
  DashboardView,
} from '../models/dashboard.model';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly dataSource = inject(ASSET_DATA_SOURCE);

  getDashboard(referenceDate = new Date()): Observable<DashboardView> {
    return this.dataSource
      .getAssets({
        search: '',
        filters: {
          categories: [], statuses: [], criticalities: [],
          locations: [], departments: [], conditions: [],
        },
        sortField: 'createdAt',
        sortOrder: 'desc',
        page: 1,
        pageSize: 1000,
      })
      .pipe(map((page) => this.buildView(page.items, referenceDate)));
  }

  private buildView(assets: Asset[], referenceDate: Date): DashboardView {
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
        outOfService: assets.filter((asset) => asset.status === 'lost' || asset.status === 'retired').length,
      },
      attention,
      utilization: {
        inUse,
        total,
        percentage: total === 0 ? 0 : Math.round((inUse / total) * 100),
      },
      distribution: {
        locations: this.buildDistribution(assets, 'location', total),
        categories: this.buildDistribution(assets, 'category', total),
        departments: this.buildDistribution(assets, 'department', total),
      },
    };
  }

  private buildAttention(assets: Asset[], referenceDate: Date): DashboardAttentionItem[] {
    const warrantyLimit = new Date(referenceDate);
    warrantyLimit.setDate(warrantyLimit.getDate() + 90);

    return assets
      .map((asset) => {
        if (asset.status === 'lost') {
          return this.attention(asset, 'lost', 'danger', 'Marked as lost');
        }
        if (asset.status === 'maintenance') {
          return this.attention(asset, 'maintenance', 'warning', 'Currently under maintenance');
        }
        if (asset.condition === 'damaged') {
          return this.attention(asset, 'damaged', 'danger', 'Condition marked as damaged');
        }
        if (asset.warrantyExpiry) {
          const expiry = new Date(`${asset.warrantyExpiry}T00:00:00`);
          if (expiry >= referenceDate && expiry <= warrantyLimit) {
            const days = Math.ceil((expiry.getTime() - referenceDate.getTime()) / 86_400_000);
            return this.attention(asset, 'warranty', 'warning', `Warranty expires in ${days} days`);
          }
        }
        if (asset.status === 'available' && !asset.assignedTo) {
          return this.attention(asset, 'unassigned', 'info', 'Available and unassigned');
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
    context: string,
  ): DashboardAttentionItem {
    return {
      id: `${asset.id}-${reason}`,
      assetId: asset.id,
      assetTag: asset.assetTag,
      assetName: asset.name,
      reason,
      severity,
      context,
    };
  }

  private buildDistribution(
    assets: Asset[],
    field: 'location' | 'category' | 'department',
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
}
