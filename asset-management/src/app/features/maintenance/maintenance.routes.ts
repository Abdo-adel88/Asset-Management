import { Routes } from '@angular/router';

export const MAINTENANCE_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./pages/maintenance-list/maintenance-list').then((module) => module.MaintenanceList),
  },
];
