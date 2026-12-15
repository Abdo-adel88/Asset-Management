import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTransloco, Translation, TranslocoLoader } from '@jsverse/transloco';
import { NEVER, Observable, of } from 'rxjs';
import { LocaleService } from '../../../../core/locale.service';
import { DashboardService } from '../../services/dashboard.service';
import { Dashboard } from './dashboard';

class DashboardTestTranslocoLoader implements TranslocoLoader {
  getTranslation(): Observable<Translation> {
    return of({});
  }
}

describe('Dashboard', () => {
  it('clamps distribution bar widths to valid percentages', () => {
    const locale = signal<'en' | 'ar'>('en');
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: LocaleService, useValue: { locale } },
        { provide: DashboardService, useValue: { getDashboard: () => NEVER } },
        provideTransloco({
          config: {
            availableLangs: ['en'],
            defaultLang: 'en',
            fallbackLang: 'en',
            reRenderOnLangChange: true,
            prodMode: true,
          },
          loader: DashboardTestTranslocoLoader,
        }),
      ],
    });

    const dashboard = TestBed.createComponent(Dashboard).componentInstance;
    expect(dashboard.distributionBarWidth(-10)).toBe(0);
    expect(dashboard.distributionBarWidth(43)).toBe(43);
    expect(dashboard.distributionBarWidth(120)).toBe(100);
  });

  it('builds a status donut gradient from the dashboard totals', () => {
    const locale = signal<'en' | 'ar'>('en');
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: LocaleService, useValue: { locale } },
        { provide: DashboardService, useValue: { getDashboard: () => NEVER } },
        provideTransloco({
          config: {
            availableLangs: ['en'],
            defaultLang: 'en',
            fallbackLang: 'en',
            reRenderOnLangChange: true,
            prodMode: true,
          },
          loader: DashboardTestTranslocoLoader,
        }),
      ],
    });

    const dashboard = TestBed.createComponent(Dashboard).componentInstance;
    expect(
      dashboard.statusGradient({
        total: 10,
        inUse: 4,
        available: 3,
        maintenance: 2,
        outOfService: 1,
      }),
    ).toBe(
      'conic-gradient(#3e6c82 0% 40%, #237a57 40% 70%, #9a671d 70% 90%, #b4483f 90% 100%)',
    );
  });

  it('formats percentages and counts in the active locale', () => {
    const locale = signal<'en' | 'ar'>('en');
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: LocaleService, useValue: { locale } },
        { provide: DashboardService, useValue: { getDashboard: () => NEVER } },
        provideTransloco({
          config: {
            availableLangs: ['en'],
            defaultLang: 'en',
            fallbackLang: 'en',
            reRenderOnLangChange: true,
            prodMode: true,
          },
          loader: DashboardTestTranslocoLoader,
        }),
      ],
    });

    const dashboard = TestBed.createComponent(Dashboard).componentInstance;
    expect(dashboard.formatPercent(43)).toBe(
      new Intl.NumberFormat('en', { style: 'percent', maximumFractionDigits: 0 }).format(0.43),
    );
    expect(dashboard.formatCount(1234)).toBe(new Intl.NumberFormat('en').format(1234));

    locale.set('ar');
    expect(dashboard.formatPercent(43)).toBe(
      new Intl.NumberFormat('ar', { style: 'percent', maximumFractionDigits: 0 }).format(0.43),
    );
    expect(dashboard.formatCount(1234)).toBe(new Intl.NumberFormat('ar').format(1234));
  });
});
