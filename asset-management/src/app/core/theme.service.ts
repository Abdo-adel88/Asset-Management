import { Injectable, signal } from '@angular/core';

export type ThemeMode = 'light' | 'dark' | 'system';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly mode = signal<ThemeMode>(this.readStoredMode());
  readonly resolvedTheme = signal<'light' | 'dark'>(this.resolveTheme(this.mode()));
  private mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

  constructor() {
    this.apply(this.mode());
    this.mediaQuery.addEventListener('change', () => {
      if (this.mode() === 'system') this.apply('system');
    });
  }

  setMode(mode: ThemeMode): void {
    this.mode.set(mode);
    localStorage.setItem('wm-theme', mode);
    this.apply(mode);
  }

  private apply(mode: ThemeMode): void {
    const resolved = this.resolveTheme(mode);
    this.resolvedTheme.set(resolved);
    document.documentElement.dataset['theme'] = resolved;
    document.documentElement.style.colorScheme = resolved;
  }

  private resolveTheme(mode: ThemeMode): 'light' | 'dark' {
    if (mode === 'system') return this.mediaQuery.matches ? 'dark' : 'light';
    return mode;
  }

  private readStoredMode(): ThemeMode {
    const stored = localStorage.getItem('wm-theme');
    return stored === 'dark' || stored === 'system' ? stored : 'light';
  }
}
