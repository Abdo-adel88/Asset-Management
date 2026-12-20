import { TestBed } from '@angular/core/testing';
import { ActivityLogService } from './activity-log.service';

describe('ActivityLogService', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({});
  });

  it('marks illustrative entries as samples for each supported entity type', () => {
    const service = TestBed.inject(ActivityLogService);
    const samples = service.events().filter((event) => event.isSample);

    expect(new Set(samples.map((event) => event.entityType))).toEqual(
      new Set(['asset', 'person', 'location', 'workOrder']),
    );
    expect(samples.map(({ entityType, occurredAt }) => [entityType, occurredAt])).toEqual([
      ['asset', '2026-01-15T08:30:00.000Z'],
      ['person', '2026-02-04T10:15:00.000Z'],
      ['location', '2026-03-12T12:00:00.000Z'],
      ['workOrder', '2026-04-20T09:45:00.000Z'],
    ]);
    expect(samples.find((event) => event.entityType === 'person')?.changedFields).toEqual([
      'Department',
    ]);
  });

  it('marks illustrative entries as samples and prepends recorded events', () => {
    const service = TestBed.inject(ActivityLogService);
    const sampleIds = service.events().filter((event) => event.isSample).map((event) => event.id);

    service.record({
      entityType: 'asset',
      entityId: 'asset-new',
      entityName: 'Test laptop',
      action: 'created',
    });

    expect(service.events()[0]).toMatchObject({
      entityType: 'asset',
      entityId: 'asset-new',
      entityName: 'Test laptop',
      action: 'created',
      actorName: 'Nour Salah',
      isSample: false,
    });
    expect(service.events().filter((event) => event.isSample).map((event) => event.id)).toEqual(
      sampleIds,
    );
  });

  it('uses supplied timestamps and generates unique IDs for recorded events', () => {
    const service = TestBed.inject(ActivityLogService);
    const event = {
      entityType: 'person' as const,
      entityId: 'person-1',
      entityName: 'Test person',
      action: 'updated' as const,
      changedFields: ['email'],
      occurredAt: '2026-01-02T03:04:05.000Z',
    };

    service.record(event);
    service.record(event);

    const recorded = service.events().slice(0, 2);
    expect(recorded[0].occurredAt).toBe(event.occurredAt);
    expect(recorded[0].changedFields).toEqual(['email']);
    expect(recorded[0].id).not.toBe(recorded[1].id);
  });
});
