import { Asset } from '../../assets/models/asset.model';

export type DashboardAttentionSeverity = 'danger' | 'warning' | 'info';
export type DashboardAttentionReason =
  'lost' | 'maintenance' | 'damaged' | 'warranty' | 'unassigned';

export interface DashboardOverview {
  total: number;
  inUse: number;
  available: number;
  maintenance: number;
  outOfService: number;
}

export interface DashboardAttentionItem {
  id: string;
  assetId: string;
  assetTag: string;
  assetName: string;
  reason: DashboardAttentionReason;
  severity: DashboardAttentionSeverity;
  contextKey: string;
  contextParams?: Record<string, string | number>;
}

export interface DashboardUtilization {
  inUse: number;
  total: number;
  percentage: number;
}

export interface DashboardDistributionItem {
  label: string;
  count: number;
  share: number;
  filterValue: string;
}

export interface DashboardDistribution {
  locations: DashboardDistributionItem[];
  categories: DashboardDistributionItem[];
  departments: DashboardDistributionItem[];
}

export interface DashboardView {
  overview: DashboardOverview;
  attention: DashboardAttentionItem[];
  utilization: DashboardUtilization;
  distribution: DashboardDistribution;
  assets: Asset[];
}
