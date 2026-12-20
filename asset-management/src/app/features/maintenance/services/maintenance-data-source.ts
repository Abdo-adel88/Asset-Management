import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { MaintenanceWorkOrder } from '../models/maintenance.model';

export const MAINTENANCE_DATA_SOURCE = new InjectionToken<MaintenanceDataSource>(
  'MAINTENANCE_DATA_SOURCE',
);

export interface MaintenanceDataSource {
  getWorkOrders(): Observable<MaintenanceWorkOrder[]>;
  createWorkOrder(
    workOrder: Omit<MaintenanceWorkOrder, 'id'>,
  ): Observable<MaintenanceWorkOrder>;
  updateWorkOrder(
    id: string,
    changes: Partial<Omit<MaintenanceWorkOrder, 'id'>>,
  ): Observable<MaintenanceWorkOrder>;
}
