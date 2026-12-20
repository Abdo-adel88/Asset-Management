export type ActivityEntityType = 'asset' | 'person' | 'location' | 'workOrder';
export type ActivityAction = 'created' | 'updated' | 'deleted';

export interface ActivityEvent {
  id: string;
  entityType: ActivityEntityType;
  entityId: string;
  entityName: string;
  action: ActivityAction;
  actorName: string;
  occurredAt: string;
  changedFields?: string[];
  isSample: boolean;
}

export type NewActivityEvent = Omit<
  ActivityEvent,
  'id' | 'actorName' | 'isSample' | 'occurredAt'
> & { occurredAt?: string };
