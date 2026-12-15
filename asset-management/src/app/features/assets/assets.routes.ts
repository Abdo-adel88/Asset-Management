import { Routes } from '@angular/router';

export const ASSET_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/assets-list/assets-list').then((module) => module.AssetsList),
  },

  {
    path: ':id',
    loadComponent: () =>
      import('./pages/asset-details/asset-details').then((module) => module.AssetDetails),
  },
];
