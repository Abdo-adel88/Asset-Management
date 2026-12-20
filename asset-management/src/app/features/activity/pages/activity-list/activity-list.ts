import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { ActivityAction, ActivityEntityType, ActivityEvent } from '../../../../core/activity.model';
import { ActivityLogService } from '../../../../core/activity-log.service';
import { LocaleService } from '../../../../core/locale.service';

@Component({
  selector: 'app-activity-list',
  imports: [FormsModule, RouterLink, InputTextModule, SelectModule, TableModule, TranslocoPipe],
  templateUrl: './activity-list.html',
  styleUrl: './activity-list.scss',
})
export class ActivityList {
  private readonly activityLog = inject(ActivityLogService);
  readonly locale = inject(LocaleService);
  readonly events = this.activityLog.events;
  readonly search = signal('');
  readonly entityType = signal<ActivityEntityType | ''>('');
  readonly action = signal<ActivityAction | ''>('');
  readonly first = signal(0);

  readonly entityOptions: Array<{ labelKey: string; value: ActivityEntityType | '' }> = [
    { labelKey: 'activity.allEntities', value: '' },
    { labelKey: 'activity.entityType.asset', value: 'asset' },
    { labelKey: 'activity.entityType.person', value: 'person' },
    { labelKey: 'activity.entityType.location', value: 'location' },
    { labelKey: 'activity.entityType.workOrder', value: 'workOrder' },
  ];
  readonly actionOptions: Array<{ labelKey: string; value: ActivityAction | '' }> = [
    { labelKey: 'activity.allActions', value: '' },
    { labelKey: 'activity.action.created', value: 'created' },
    { labelKey: 'activity.action.updated', value: 'updated' },
    { labelKey: 'activity.action.deleted', value: 'deleted' },
  ];

  readonly filteredEvents = computed(() => {
    const query = this.search().trim().toLocaleLowerCase();
    return this.events()
      .filter((event) => !this.entityType() || event.entityType === this.entityType())
      .filter((event) => !this.action() || event.action === this.action())
      .filter(
        (event) =>
          !query ||
          [
            event.entityName,
            event.actorName,
            event.action,
            event.entityType,
            ...(event.changedFields ?? []),
          ]
            .join(' ')
            .toLocaleLowerCase()
            .includes(query),
      )
      .sort((left, right) => Date.parse(right.occurredAt) - Date.parse(left.occurredAt));
  });

  setSearch(value: string): void {
    this.search.set(value);
    this.first.set(0);
  }

  setEntityType(value: ActivityEntityType | ''): void {
    this.entityType.set(value);
    this.first.set(0);
  }

  setAction(value: ActivityAction | ''): void {
    this.action.set(value);
    this.first.set(0);
  }

  clearFilters(): void {
    this.search.set('');
    this.entityType.set('');
    this.action.set('');
    this.first.set(0);
  }

  emptyStateKey(): string {
    if (!this.events().length) return 'activity.emptyTitle';
    return this.filteredEvents().length ? '' : 'activity.noResultsTitle';
  }

  sourceLabelKey(event: ActivityEvent): string {
    return event.isSample ? 'activity.sample' : 'activity.session';
  }

  changedFieldsLabel(event: ActivityEvent): string {
    return event.action === 'updated' ? (event.changedFields ?? []).join(', ') : '';
  }

  eventLink(event: ActivityEvent): string {
    switch (event.entityType) {
      case 'asset':
        return `/assets/${event.entityId}`;
      case 'person':
        return `/people/${event.entityId}`;
      case 'location':
        return '/locations';
      case 'workOrder':
        return '/maintenance';
    }
  }

  formatOccurredAt(event: ActivityEvent): string {
    return new Intl.DateTimeFormat(this.locale.locale(), {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(event.occurredAt));
  }
}
