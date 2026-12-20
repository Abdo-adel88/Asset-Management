import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { routes } from '../../../../app.routes';
import { ActivityEvent } from '../../../../core/activity.model';
import { ActivityLogService } from '../../../../core/activity-log.service';
import { LocaleService } from '../../../../core/locale.service';
import { ActivityList } from './activity-list';

describe('ActivityList', () => {
  const events: ActivityEvent[] = [
    {
      id: 'asset-event',
      entityType: 'asset',
      entityId: 'asset-1',
      entityName: 'Dell Laptop',
      action: 'updated',
      actorName: 'Nour Salah',
      occurredAt: '2026-12-19T10:00:00.000Z',
      changedFields: ['Location', 'Status'],
      isSample: false,
    },
    {
      id: 'person-event',
      entityType: 'person',
      entityId: 'person-1',
      entityName: 'Mariam Hassan',
      action: 'created',
      actorName: 'Nour Salah',
      occurredAt: '2026-12-20T10:00:00.000Z',
      isSample: true,
    },
    {
      id: 'location-event',
      entityType: 'location',
      entityId: 'location-1',
      entityName: 'Cairo Office',
      action: 'deleted',
      actorName: 'Nour Salah',
      occurredAt: '2026-12-18T10:00:00.000Z',
      isSample: false,
    },
    {
      id: 'work-order-event',
      entityType: 'workOrder',
      entityId: 'work-order-1',
      entityName: 'Screen replacement',
      action: 'created',
      actorName: 'Nour Salah',
      occurredAt: '2026-12-17T10:00:00.000Z',
      isSample: false,
    },
  ];

  function createPage(initialEvents = events) {
    TestBed.configureTestingModule({
      providers: [
        ActivityList,
        { provide: ActivityLogService, useValue: { events: signal(initialEvents) } },
        { provide: LocaleService, useValue: { locale: () => 'en' } },
      ],
    });
    return TestBed.inject(ActivityList);
  }

  it('registers Activity as a lazy-loaded route', async () => {
    const activityRoute = routes.find((route) => route.path === 'activity');

    expect(activityRoute?.loadChildren).toBeTypeOf('function');
    const lazyRoutes = await activityRoute?.loadChildren?.();
    expect(lazyRoutes).toEqual(expect.arrayContaining([expect.objectContaining({ path: '' })]));
  });

  it('searches names, actor, action, entity type, and changed field names', () => {
    const page = createPage();

    for (const query of ['dell laptop', 'nour salah', 'updated', 'asset', 'location']) {
      page.setSearch(query);
      expect(page.filteredEvents().length).toBeGreaterThan(0);
    }

    page.setSearch('screen');
    expect(page.filteredEvents().map((event) => event.id)).toEqual(['work-order-event']);
  });

  it('filters by entity type and action independently', () => {
    const page = createPage();
    page.setEntityType('location');
    expect(page.filteredEvents().map((event) => event.id)).toEqual(['location-event']);

    page.setEntityType('');
    page.setAction('created');
    expect(page.filteredEvents().map((event) => event.id)).toEqual([
      'person-event',
      'work-order-event',
    ]);
  });

  it('orders matching events newest first', () => {
    const page = createPage();

    expect(page.filteredEvents().map((event) => event.id)).toEqual([
      'person-event',
      'asset-event',
      'location-event',
      'work-order-event',
    ]);
  });

  it('distinguishes sample events from events recorded this session', () => {
    const page = createPage();

    expect(page.sourceLabelKey(events[1])).toBe('activity.sample');
    expect(page.sourceLabelKey(events[0])).toBe('activity.session');
  });

  it('shows changed field names only for updates', () => {
    const page = createPage();

    expect(page.changedFieldsLabel(events[0])).toBe('Location, Status');
    expect(page.changedFieldsLabel(events[1])).toBe('');
  });

  it('shows the empty state when the event feed is empty', () => {
    const emptyPage = createPage([]);
    expect(emptyPage.emptyStateKey()).toBe('activity.emptyTitle');
  });

  it('shows a no-results state when search excludes every event', () => {
    const page = createPage();
    page.setSearch('not present');
    expect(page.emptyStateKey()).toBe('activity.noResultsTitle');
  });

  it('links events to their available detail or list route', () => {
    const page = createPage();

    expect(page.eventLink(events[0])).toBe('/assets/asset-1');
    expect(page.eventLink(events[1])).toBe('/people/person-1');
    expect(page.eventLink(events[2])).toBe('/locations');
    expect(page.eventLink(events[3])).toBe('/maintenance');
  });

  it('links sample assets and people to seeded detail IDs', () => {
    const sampleEvents = new ActivityLogService().events().filter((event) => event.isSample);
    const sampleAsset = sampleEvents.find((event) => event.entityType === 'asset');
    const samplePerson = sampleEvents.find((event) => event.entityType === 'person');
    const page = createPage(sampleEvents);

    expect(sampleAsset?.entityId).toBe('asset-1');
    expect(samplePerson?.entityId).toBe('emp-1');
    expect(page.eventLink(sampleAsset!)).toBe('/assets/asset-1');
    expect(page.eventLink(samplePerson!)).toBe('/people/emp-1');
  });
});
