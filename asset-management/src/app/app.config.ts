import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { registerLocaleData } from '@angular/common';
import localeAr from '@angular/common/locales/ar';
import localeEn from '@angular/common/locales/en';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideTransloco } from '@jsverse/transloco';
import { providePrimeNG } from 'primeng/config';
import Aura from '@primeuix/themes/aura';
import { routes } from './app.routes';
import { ASSET_DATA_SOURCE } from './features/assets/services/asset-data-source';
import { MockAssetDataSource } from './features/assets/services/mock-asset-data-source';
import { PEOPLE_DATA_SOURCE } from './features/people/services/people-data-source';
import { MockPeopleDataSource } from './features/people/services/mock-people-data-source';
import { LOCATION_DATA_SOURCE } from './features/locations/services/location-data-source';
import { MockLocationDataSource } from './features/locations/services/mock-location-data-source';
import { MAINTENANCE_DATA_SOURCE } from './features/maintenance/services/maintenance-data-source';
import { MockMaintenanceDataSource } from './features/maintenance/services/mock-maintenance-data-source';
import { TranslocoHttpLoader } from './core/transloco.loader';

registerLocaleData(localeEn, 'en');
registerLocaleData(localeAr, 'ar');

export const appConfig: ApplicationConfig = {
  providers: [
    { provide: LOCALE_ID, useValue: 'en' },
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(),
    provideRouter(routes),
    provideTransloco({
      config: {
        availableLangs: ['en', 'ar'],
        defaultLang: 'en',
        fallbackLang: 'en',
        reRenderOnLangChange: true,
        prodMode: false,
      },
      loader: TranslocoHttpLoader,
    }),
    providePrimeNG({
      theme: { preset: Aura },
      license:
        'eyJpZCI6ImJmZDVlMzI4LWVmNzgtNDY3OS1iOWMwLWY2ZmY5MjA0Y2Q1MSIsInByb2R1Y3QiOiJwcmltZXVpIiwidGllciI6ImNvbW11bml0eSIsInR5cGUiOiJkZXYiLCJpYXQiOjE3OTcyNTUzOTMsImV4cCI6MTgyODc5MTM5M30.XNYFbIfVEfau1IyhggUf62EAbrQsttFcACfY1WVJzPOTG0RU_hRpgRA4pMo6JzB1We4srDe97raQkmHc-l5uCw',
    }),
    { provide: ASSET_DATA_SOURCE, useExisting: MockAssetDataSource },
    { provide: PEOPLE_DATA_SOURCE, useExisting: MockPeopleDataSource },
    { provide: LOCATION_DATA_SOURCE, useExisting: MockLocationDataSource },
    { provide: MAINTENANCE_DATA_SOURCE, useExisting: MockMaintenanceDataSource },
  ],
};
