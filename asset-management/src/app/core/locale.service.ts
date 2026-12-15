import { Injectable, inject, signal } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';

export type AppLocale = 'en' | 'ar';

@Injectable({ providedIn: 'root' })
export class LocaleService {
  private readonly transloco = inject(TranslocoService);
  readonly locale = signal<AppLocale>(this.readStoredLocale());

  constructor() {
    this.apply(this.locale());
  }

  setLocale(locale: AppLocale): void {
    this.locale.set(locale);
    localStorage.setItem('wm-locale', locale);
    this.apply(locale);
  }

  toggle(): void {
    this.setLocale(this.locale() === 'en' ? 'ar' : 'en');
  }

  private apply(locale: AppLocale): void {
    this.transloco.setActiveLang(locale);
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
  }

  private readStoredLocale(): AppLocale {
    return localStorage.getItem('wm-locale') === 'ar' ? 'ar' : 'en';
  }
}
