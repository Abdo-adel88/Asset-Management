export interface Location {
  id: string;
  name: string;
}

export interface LocationDirectoryRow extends Location {
  assignedAssetsCount: number;
  employeeCount: number;
}
