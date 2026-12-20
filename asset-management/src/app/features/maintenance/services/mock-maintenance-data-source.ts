import { Injectable } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { MaintenanceWorkOrder } from '../models/maintenance.model';
import { MaintenanceDataSource } from './maintenance-data-source';

@Injectable({ providedIn: 'root' })
export class MockMaintenanceDataSource implements MaintenanceDataSource {
  private workOrders: MaintenanceWorkOrder[] = [
    {
      id: 'wo-seed-1',
      assetId: 'asset-1',
      title: 'Battery replacement',
      description: 'Battery no longer holds charge.',
      priority: 'high',
      status: 'open',
      reportedAt: '2026-12-10',
    },
    {
      id: 'wo-seed-2',
      assetId: 'asset-3',
      title: 'Keyboard repair',
      description: 'Several keys do not respond.',
      priority: 'medium',
      status: 'inProgress',
      reportedAt: '2026-12-08',
      scheduledFor: '2026-12-22',
    },
    {
      id: 'wo-seed-3',
      assetId: 'asset-5',
      title: 'Screen replacement',
      description: 'Cracked display replaced.',
      priority: 'urgent',
      status: 'completed',
      reportedAt: '2026-12-01',
      resolutionNote: 'Display replaced and tested.',
    },
    {
      id: 'wo-seed-4',
      assetId: 'asset-7',
      title: 'Dock inspection',
      description: 'Intermittent connection reported.',
      priority: 'low',
      status: 'cancelled',
      reportedAt: '2026-11-28',
      resolutionNote: 'Request cancelled by reporter.',
    },
  ];

  private nextWorkOrderNumber = 1;

  getWorkOrders(): Observable<MaintenanceWorkOrder[]> {
    return of(this.workOrders.map((workOrder) => ({ ...workOrder })));
  }

  createWorkOrder(workOrder: Omit<MaintenanceWorkOrder, 'id'>): Observable<MaintenanceWorkOrder> {
    const created: MaintenanceWorkOrder = {
      ...workOrder,
      id: `wo-${this.nextWorkOrderNumber++}`,
    };
    this.workOrders = [created, ...this.workOrders];
    return of({ ...created });
  }

  updateWorkOrder(
    id: string,
    changes: Partial<Omit<MaintenanceWorkOrder, 'id'>>,
  ): Observable<MaintenanceWorkOrder> {
    const index = this.workOrders.findIndex((workOrder) => workOrder.id === id);
    if (index < 0) {
      return throwError(() => new Error('Work order not found'));
    }

    const updated: MaintenanceWorkOrder = {
      ...this.workOrders[index],
      ...changes,
      id,
    };
    this.workOrders = this.workOrders.map((workOrder, workOrderIndex) =>
      workOrderIndex === index ? updated : workOrder,
    );
    return of({ ...updated });
  }
}
