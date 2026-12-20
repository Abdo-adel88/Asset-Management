import { Injectable, inject } from '@angular/core';
import { Observable, combineLatest, map, of, switchMap, tap, throwError } from 'rxjs';
import { ActivityLogService } from '../../../core/activity-log.service';
import { Asset } from '../../assets/models/asset.model';
import { ASSET_DATA_SOURCE } from '../../assets/services/asset-data-source';
import { getAllAssets } from '../../assets/services/get-all-assets';
import {
  MaintenanceDirectory,
  MaintenanceQuery,
  MaintenanceSummary,
  MaintenanceWorkOrder,
  MaintenanceWorkOrderRow,
} from '../models/maintenance.model';
import { MAINTENANCE_DATA_SOURCE } from './maintenance-data-source';

@Injectable({ providedIn: 'root' })
export class MaintenanceService {
  private readonly source = inject(MAINTENANCE_DATA_SOURCE);
  private readonly assetSource = inject(ASSET_DATA_SOURCE);
  private readonly activityLog = inject(ActivityLogService);

  getDirectory(query: MaintenanceQuery): Observable<MaintenanceDirectory> {
    return combineLatest([
      this.source.getWorkOrders(),
      getAllAssets(this.assetSource, this.unfilteredAssetQuery()),
    ]).pipe(
      map(([workOrders, assets]) => {
        const assetsById = new Map(assets.map((asset) => [asset.id, asset]));
        const rows = workOrders.map((workOrder) => {
          const asset = assetsById.get(workOrder.assetId);
          if (!asset) throw new Error('Asset not found');
          return this.toDirectoryRow(workOrder, asset);
        });

        return {
          summary: this.getSummary(workOrders),
          assets: assets.map(({ id, assetTag, name }) => ({ id, assetTag, name })),
          workOrders: rows.filter((row) => this.matchesQuery(row, query)),
        };
      }),
    );
  }

  createWorkOrder(workOrder: Omit<MaintenanceWorkOrder, 'id'>): Observable<MaintenanceWorkOrder> {
    return this.requireAsset(workOrder.assetId).pipe(
      switchMap(() =>
        this.source.createWorkOrder(workOrder).pipe(
          tap((created) =>
            this.activityLog.record({
              entityType: 'workOrder',
              entityId: created.id,
              entityName: created.title,
              action: 'created',
            }),
          ),
        ),
      ),
    );
  }

  updateWorkOrder(
    id: string,
    changes: Partial<Omit<MaintenanceWorkOrder, 'id'>>,
  ): Observable<MaintenanceWorkOrder> {
    return this.source.getWorkOrders().pipe(
      switchMap((workOrders) => {
        const existing = workOrders.find((workOrder) => workOrder.id === id);
        if (!existing) return throwError(() => new Error('Work order not found'));

        return this.requireAsset(changes.assetId ?? existing.assetId).pipe(
          switchMap(() =>
            this.source.updateWorkOrder(id, changes).pipe(
              tap((updated) => this.recordWorkOrderUpdate(existing, updated)),
            ),
          ),
        );
      }),
    );
  }

  private recordWorkOrderUpdate(
    existing: MaintenanceWorkOrder,
    updated: MaintenanceWorkOrder,
  ): void {
    const excludedFields = new Set([
      'id',
      'assetId',
      'createdAt',
      'updatedAt',
      'reportedAt',
      'scheduledFor',
    ]);
    const previous = existing as unknown as Record<string, unknown>;
    const current = updated as unknown as Record<string, unknown>;
    const changedFields = Object.keys(current).filter(
      (field) =>
        !excludedFields.has(field) &&
        JSON.stringify(previous[field]) !== JSON.stringify(current[field]),
    );

    this.activityLog.record({
      entityType: 'workOrder',
      entityId: updated.id,
      entityName: updated.title,
      action: 'updated',
      changedFields,
    });
  }

  private requireAsset(assetId: string): Observable<Asset> {
    return this.assetSource
      .getAsset(assetId)
      .pipe(
        switchMap((asset) => (asset ? of(asset) : throwError(() => new Error('Asset not found')))),
      );
  }

  private toDirectoryRow(workOrder: MaintenanceWorkOrder, asset: Asset): MaintenanceWorkOrderRow {
    return {
      ...workOrder,
      assetTag: asset.assetTag,
      assetName: asset.name,
    };
  }

  private getSummary(workOrders: MaintenanceWorkOrder[]): MaintenanceSummary {
    return {
      total: workOrders.length,
      open: workOrders.filter((workOrder) => workOrder.status === 'open').length,
      inProgress: workOrders.filter((workOrder) => workOrder.status === 'inProgress').length,
      completed: workOrders.filter((workOrder) => workOrder.status === 'completed').length,
    };
  }

  private matchesQuery(row: MaintenanceWorkOrderRow, query: MaintenanceQuery): boolean {
    const search = query.search.trim().toLocaleLowerCase();
    const matchesSearch =
      !search ||
      [row.title, row.description, row.assetTag, row.assetName].some((value) =>
        value.toLocaleLowerCase().includes(search),
      );
    const matchesStatus = !query.statuses.length || query.statuses.includes(row.status);
    const matchesPriority = !query.priorities.length || query.priorities.includes(row.priority);

    return matchesSearch && matchesStatus && matchesPriority;
  }

  private unfilteredAssetQuery() {
    return {
      search: '',
      filters: {
        categories: [],
        statuses: [],
        criticalities: [],
        locations: [],
        departments: [],
        conditions: [],
      },
      sortField: 'createdAt' as const,
      sortOrder: 'asc' as const,
      page: 1,
      pageSize: 1000,
    };
  }
}
