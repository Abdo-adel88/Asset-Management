import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { ButtonModule } from 'primeng/button';
import { LocaleService } from '../../../../core/locale.service';
import { DashboardOverview, DashboardView } from '../../models/dashboard.model';
import { DashboardService } from '../../services/dashboard.service';

@Component({
  standalone: true,
  imports: [CommonModule, RouterLink, ButtonModule, TranslocoPipe],
  selector: 'app-dashboard',
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard {
  private readonly dashboardService = inject(DashboardService);
  private readonly destroyRef = inject(DestroyRef);
  readonly locale = inject(LocaleService);

  readonly view = signal<DashboardView | null>(null);
  readonly loading = signal(true);
  readonly error = signal(false);

  constructor() {
    this.load();
  }

  formatPercent(value: number): string {
    return new Intl.NumberFormat(this.locale.locale(), {
      style: 'percent',
      maximumFractionDigits: 0,
    }).format(value / 100);
  }

  formatCount(value: number): string {
    return new Intl.NumberFormat(this.locale.locale()).format(value);
  }

  distributionBarWidth(value: number): number {
    return Math.min(100, Math.max(0, value));
  }

  statusGradient(overview: DashboardOverview): string {
    const segments = [
      { value: overview.inUse, color: '#3e6c82' },
      { value: overview.available, color: '#237a57' },
      { value: overview.maintenance, color: '#9a671d' },
      { value: overview.outOfService, color: '#b4483f' },
    ].filter((segment) => segment.value > 0);

    if (segments.length === 0) return '#edf1f0';

    let start = 0;
    const stops = segments.map((segment) => {
      const end = start + (segment.value / overview.total) * 100;
      const stop = `${segment.color} ${start}% ${end}%`;
      start = end;
      return stop;
    });

    return `conic-gradient(${stops.join(', ')})`;
  }

  load(): void {
    this.loading.set(true);
    this.error.set(false);
    this.dashboardService
      .getDashboard()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (view) => {
          this.view.set(view);
          this.loading.set(false);
        },
        error: () => {
          this.error.set(true);
          this.loading.set(false);
        },
      });
  }
}
