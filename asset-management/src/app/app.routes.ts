import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'assets' },
  {
    path: 'assets',
    loadChildren: () =>
      import('./features/assets/assets.routes').then((module) => module.ASSET_ROUTES),
  },
  { path: '**', redirectTo: 'assets' },
];
