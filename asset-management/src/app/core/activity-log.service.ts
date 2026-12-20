import { Injectable, signal } from '@angular/core';
import { ActivityEvent, NewActivityEvent } from './activity.model';

const SAMPLE_ACTIVITY_EVENTS: ActivityEvent[] = [
  {
    id: 'activity-sample-asset',
    entityType: 'asset',
    entityId: 'asset-laptop-001',
    entityName: 'Dell Latitude 5450',
    action: 'created',
    actorName: 'Nour Salah',
    occurredAt: '2026-01-15T08:30:00.000Z',
    isSample: true,
  },
  {
    id: 'activity-sample-person',
    entityType: 'person',
    entityId: 'person-001',
    entityName: 'Mariam Hassan',
    action: 'updated',
    actorName: 'Nour Salah',
    occurredAt: '2026-02-04T10:15:00.000Z',
    changedFields: ['Department'],
    isSample: true,
  },
  {
    id: 'activity-sample-location',
    entityType: 'location',
    entityId: 'loc-cairo',
    entityName: 'Cairo',
    action: 'updated',
    actorName: 'Nour Salah',
    occurredAt: '2026-03-12T12:00:00.000Z',
    changedFields: ['Location name'],
    isSample: true,
  },
  {
    id: 'activity-sample-work-order',
    entityType: 'workOrder',
    entityId: 'work-order-001',
    entityName: 'Laptop inspection',
    action: 'created',
    actorName: 'Nour Salah',
    occurredAt: '2026-04-20T09:45:00.000Z',
    isSample: true,
  },
];

@Injectable({ providedIn: 'root' })
export class ActivityLogService {
  private readonly eventState = signal<ActivityEvent[]>(SAMPLE_ACTIVITY_EVENTS);
  readonly events = this.eventState.asReadonly();
  private nextId = 0;

  record(event: NewActivityEvent): void {
    const recorded: ActivityEvent = {
      ...event,
      id: `activity-${Date.now()}-${this.nextId++}`,
      actorName: 'Nour Salah',
      occurredAt: event.occurredAt ?? new Date().toISOString(),
      isSample: false,
    };
    this.eventState.update((events) => [recorded, ...events]);
  }
}
