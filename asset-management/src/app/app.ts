import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TranslocoPipe } from '@jsverse/transloco';
import { SelectModule } from 'primeng/select';
import { ThemeMode, ThemeService } from './core/theme.service';
import { LocaleService } from './core/locale.service';

@Component({
  imports: [RouterOutlet, RouterLink, RouterLinkActive, FormsModule, TranslocoPipe, SelectModule],
  selector: 'app-root',
  styleUrl: './app.scss',
  template: `
    <div class="app-shell" [class.mobile-nav-open]="mobileNavOpen()">
      <aside class="sidebar">
        <div class="brand">
          <span class="brand-mark"><i class="pi pi-box"></i></span>
          <span class="brand-copy"
            ><strong>{{ 'shell.brand' | transloco }}</strong
            ><small>{{ 'shell.product' | transloco }}</small></span
          >
        </div>
        <nav class="primary-nav" [attr.aria-label]="'shell.workspace' | transloco">
          <p class="nav-label">{{ 'shell.workspace' | transloco }}</p>
          <a
            routerLink="/assets"
            routerLinkActive="active"
            [routerLinkActiveOptions]="{ exact: false }"
            (click)="closeMobileNav()"
          >
            <i class="pi pi-box"></i><span>{{ 'shell.assets' | transloco }}</span
            ><small>10</small>
          </a>
          <a
            routerLink="/dashboard"
            routerLinkActive="active"
            [routerLinkActiveOptions]="{ exact: true }"
            (click)="closeMobileNav()"
          >
            <i class="pi pi-chart-bar"></i><span>{{ 'shell.dashboard' | transloco }}</span>
          </a>
          <a
            routerLink="/people"
            routerLinkActive="active"
            [routerLinkActiveOptions]="{ exact: false }"
            (click)="closeMobileNav()"
          >
            <i class="pi pi-users"></i><span>{{ 'shell.people' | transloco }}</span>
          </a>
          <a
            routerLink="/locations"
            routerLinkActive="active"
            [routerLinkActiveOptions]="{ exact: false }"
            (click)="closeMobileNav()"
          >
            <i class="pi pi-building"></i><span>{{ 'shell.locations' | transloco }}</span>
          </a>
          <p class="nav-label">{{ 'shell.operations' | transloco }}</p>
          <a
            routerLink="/maintenance"
            routerLinkActive="active"
            [routerLinkActiveOptions]="{ exact: false }"
            (click)="closeMobileNav()"
          >
            <i class="pi pi-wrench"></i><span>{{ 'shell.maintenance' | transloco }}</span>
          </a>
          <a
            routerLink="/activity"
            routerLinkActive="active"
            [routerLinkActiveOptions]="{ exact: false }"
            (click)="closeMobileNav()"
          >
            <i class="pi pi-history"></i><span>{{ 'shell.activity' | transloco }}</span>
          </a>
          <a
            routerLink="/reports"
            routerLinkActive="active"
            [routerLinkActiveOptions]="{ exact: false }"
            (click)="closeMobileNav()"
          >
            <i class="pi pi-file"></i><span>{{ 'shell.reports' | transloco }}</span>
          </a>
        </nav>
        <div class="sidebar-user">
          <span class="avatar">NS</span>
          <span
            ><strong>Nour Salah</strong><small>{{ 'shell.managerRole' | transloco }}</small></span
          >
          <i class="pi pi-ellipsis-v"></i>
        </div>
      </aside>
      <button
        class="nav-backdrop"
        type="button"
        [attr.aria-label]="'shell.closeNavigation' | transloco"
        (click)="closeMobileNav()"
      ></button>
      <div class="app-workarea">
        <header class="topbar">
          <button
            class="mobile-menu"
            type="button"
            [attr.aria-label]="'shell.toggleNavigation' | transloco"
            (click)="toggleMobileNav()"
          >
            <i class="pi pi-bars"></i>
          </button>
          <nav class="breadcrumbs" aria-label="Breadcrumb">
            <span>{{ 'shell.operations' | transloco }}</span
            ><i class="pi pi-angle-right"></i><strong>{{ breadcrumbKey | transloco }}</strong>
          </nav>
          <div class="topbar-actions">
            <p-select
              class="theme-select"
              [options]="themeOptions"
              optionLabel="labelKey"
              optionValue="value"
              [ngModel]="themeMode()"
              (ngModelChange)="setTheme($event)"
              [attr.aria-label]="themeMode()"
            >
              <ng-template #selectedItem let-option>
                {{ option.labelKey | transloco }}
              </ng-template>
              <ng-template #item let-option>
                {{ option.labelKey | transloco }}
              </ng-template>
            </p-select>
            <button
              class="language-toggle"
              type="button"
              [attr.aria-label]="
                locale.locale() === 'ar'
                  ? ('shell.toggleEnglish' | transloco)
                  : ('shell.toggleArabic' | transloco)
              "
              (click)="toggleLanguage()"
            >
              {{ locale.locale() === 'ar' ? 'EN' : 'AR' }}
            </button>
            <button type="button" [attr.aria-label]="'shell.search' | transloco">
              <i class="pi pi-search"></i>
            </button>
            <button type="button" [attr.aria-label]="'shell.notifications' | transloco">
              <i class="pi pi-bell"></i><span class="notification-dot"></span>
            </button>
            <span class="topbar-avatar">NS</span>
          </div>
        </header>
        <div class="app-content"><router-outlet /></div>
      </div>
    </div>
  `,
})
export class App {
  private readonly router = inject(Router);
  private readonly theme = inject(ThemeService);
  readonly locale = inject(LocaleService);
  readonly mobileNavOpen = signal(false);
  readonly rtl = signal(this.locale.locale() === 'ar');
  readonly themeMode = this.theme.mode;
  readonly themeOptions: Array<{ labelKey: string; value: ThemeMode }> = [
    { labelKey: 'shell.themeLight', value: 'light' },
    { labelKey: 'shell.themeDark', value: 'dark' },
    { labelKey: 'shell.themeSystem', value: 'system' },
  ];

  get breadcrumbKey(): string {
    if (this.router.url.startsWith('/dashboard')) return 'shell.dashboard';
    if (this.router.url.startsWith('/people')) return 'shell.people';
    if (this.router.url.startsWith('/locations')) return 'shell.locations';
    if (this.router.url.startsWith('/maintenance')) return 'shell.maintenance';
    if (this.router.url.startsWith('/activity')) return 'shell.activity';
    if (this.router.url.startsWith('/reports')) return 'shell.reports';
    return 'shell.assets';
  }

  setTheme(value: ThemeMode): void {
    this.theme.setMode(value);
  }

  toggleLanguage(): void {
    this.locale.toggle();
    this.rtl.set(this.locale.locale() === 'ar');
    this.mobileNavOpen.set(false);
  }

  toggleMobileNav(): void {
    this.mobileNavOpen.update((open) => !open);
  }
  closeMobileNav(): void {
    this.mobileNavOpen.set(false);
  }
}
