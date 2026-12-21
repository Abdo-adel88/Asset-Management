import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { App } from './app';
import { LocaleService } from './core/locale.service';
import { ThemeService } from './core/theme.service';

describe('App breadcrumb', () => {
  const router = { url: '/dashboard' };

  beforeEach(() => {
    router.url = '/dashboard';
    TestBed.configureTestingModule({
      providers: [
        { provide: Router, useValue: router },
        { provide: LocaleService, useValue: { locale: signal('en') } },
        { provide: ThemeService, useValue: { mode: signal('light') } },
      ],
    });
  });

  it('reflects the active dashboard, people, locations, maintenance, activity, or assets route', () => {
    const app = TestBed.runInInjectionContext(() => new App());

    expect(app.breadcrumbKey).toBe('shell.dashboard');
    router.url = '/people/emp-1';
    expect(app.breadcrumbKey).toBe('shell.people');
    router.url = '/locations';
    expect(app.breadcrumbKey).toBe('shell.locations');
    router.url = '/maintenance';
    expect(app.breadcrumbKey).toBe('shell.maintenance');
    router.url = '/activity';
    expect(app.breadcrumbKey).toBe('shell.activity');
    router.url = '/reports';
    expect(app.breadcrumbKey).toBe('shell.reports');
    router.url = '/assets';
    expect(app.breadcrumbKey).toBe('shell.assets');
  });
});
