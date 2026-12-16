import { Asset } from '../../assets/models/asset.model';

export type EmploymentStatus = 'active' | 'inactive';
export type AssignedAssetFilter = 'all' | 'yes' | 'no';

export interface Person {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  department: string;
  jobTitle: string;
  locationId: string;
  employmentStatus: EmploymentStatus;
}

export interface PeopleQuery {
  search: string;
  departments: string[];
  locations: string[];
  employmentStatuses: EmploymentStatus[];
  hasAssignedAssets: AssignedAssetFilter;
}

export interface PersonDirectoryRow extends Person {
  assignedAssetsCount: number;
  recordedAssetValue: number;
  hasPartialAssetValue: boolean;
}

export interface PeopleSummary {
  total: number;
  withAssignedAssets: number;
  withoutAssignedAssets: number;
}

export interface PersonDetails extends PersonDirectoryRow {
  assets: Asset[];
}

export interface PeopleDirectory {
  summary: PeopleSummary;
  people: PersonDirectoryRow[];
}
