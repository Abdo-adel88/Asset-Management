export type WorkOrderStatus = 'open' | 'inProgress' | 'completed' | 'cancelled';
export type MaintenancePriority = 'low' | 'medium' | 'high' | 'urgent';

export interface MaintenanceWorkOrder {
  id: string;
  assetId: string;
  title: string;
  description: string;
  priority: MaintenancePriority;
  status: WorkOrderStatus;
  reportedAt: string;
  scheduledFor?: string;
  resolutionNote?: string;
}

export interface MaintenanceWorkOrderRow extends MaintenanceWorkOrder {
  assetTag: string;
  assetName: string;
}

export interface MaintenanceQuery {
  search: string;
  statuses: WorkOrderStatus[];
  priorities: MaintenancePriority[];
}

export interface MaintenanceSummary {
  total: number;
  open: number;
  inProgress: number;
  completed: number;
}

export interface MaintenanceDirectory {
  summary: MaintenanceSummary;
  assets: MaintenanceAssetOption[];
  workOrders: MaintenanceWorkOrderRow[];
}

export interface MaintenanceAssetOption {
  id: string;
  assetTag: string;
  name: string;
}
