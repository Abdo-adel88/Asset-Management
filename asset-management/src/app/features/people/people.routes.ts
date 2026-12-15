import { Routes } from '@angular/router';

export const PEOPLE_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./pages/people-list/people-list').then((module) => module.PeopleList),
  },
  {
    path: ':id',
    loadComponent: () =>
      import('./pages/person-details/person-details').then((module) => module.PersonDetails),
  },
];
