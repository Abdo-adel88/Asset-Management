export type AssetStatus = 'available' | 'assigned' | 'maintenance' | 'lost' | 'retired';
export type AssetCondition = 'new' | 'good' | 'fair' | 'damaged';
export type AssetCriticality = 'critical' | 'high' | 'medium' | 'low';

export interface Asset {
  id: string;
  assetTag: string;
  name: string;
  category: string;
  manufacturer: string;
  model?: string;
  serialNumber: string;
  status: AssetStatus;
  condition: AssetCondition;
  criticality: AssetCriticality;
  assignedTo?: {
    id: string;
    name: string;
  };
  department?: string;
  locationId: string;
  purchaseDate: string;
  purchaseCost?: number;
  warrantyExpiry?: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AssetFilters {
  categories: string[];
  statuses: AssetStatus[];
  criticalities: AssetCriticality[];
  locations: string[];
  departments: string[];
  conditions: AssetCondition[];
}

export interface AssetQuery {
  search: string;
  filters: AssetFilters;
  sortField: 'name' | 'purchaseDate' | 'warrantyExpiry' | 'criticality' | 'createdAt';
  sortOrder: 'asc' | 'desc';
  page: number;
  pageSize: number;
}

export interface AssetPage {
  items: Asset[];
  total: number;
  page: number;
  pageSize: number;
}

export interface AssetSummary {
  total: number;
  available: number;
  assigned: number;
  maintenance: number;
  retired: number;
}
