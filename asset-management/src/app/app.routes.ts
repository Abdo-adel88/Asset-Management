import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'assets' },
  {
    path: 'assets',
    loadChildren: () =>
      import('./features/assets/assets.routes').then((module) => module.ASSET_ROUTES),
  },
  {
    path: 'dashboard',
    loadChildren: () =>
      import('./features/dashboard/dashboard.routes').then((module) => module.DASHBOARD_ROUTES),
  },
  {
    path: 'people',
    loadChildren: () =>
      import('./features/people/people.routes').then((module) => module.PEOPLE_ROUTES),
  },
  {
    path: 'locations',
    loadChildren: () =>
      import('./features/locations/locations.routes').then((module) => module.LOCATIONS_ROUTES),
  },
  {
    path: 'maintenance',
    loadChildren: () =>
      import('./features/maintenance/maintenance.routes').then(
        (module) => module.MAINTENANCE_ROUTES,
      ),
  },
  {
    path: 'activity',
    loadChildren: () =>
      import('./features/activity/activity.routes').then((module) => module.ACTIVITY_ROUTES),
  },
  {
    path: 'reports',
    loadChildren: () =>
      import('./features/reports/reports.routes').then((module) => module.REPORTS_ROUTES),
  },
  { path: '**', redirectTo: 'assets' },
];
