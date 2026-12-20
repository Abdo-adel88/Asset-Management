# Activity Log Design

## Summary

Add an Activity page that shows a searchable, filterable timeline of successful
changes made to assets, people, locations, and maintenance work orders. The
current application uses mock data, so recorded events are kept in memory for
the current browser session and are cleared on reload. This is an application
activity feed, not a persistent or security-grade audit log.

## Scope

- Add a lazy-loaded `/activity` route, connect the Operations navigation item,
  and show the Activity breadcrumb.
- Display the newest activity first with pagination, text search, and filters
  for entity type and action.
- Support events for successful asset, person, location, and work-order creates
  and updates. Record successful location deletion, the only deletion operation
  currently available in these features.
- Show the action, entity name, mock current user, timestamp, and changed field
  names for updates. Do not store old or new field values.
- Link activity to the relevant feature page; use entity detail routes where
  they exist and feature list routes otherwise.
- Include a small set of explicitly labeled illustrative sample events so the
  page is useful before the user makes changes. Clearly distinguish these from
  events recorded during the current session.
- Provide empty and no-results states; localize the page in English and Arabic
  and preserve RTL/LTR behavior.

## Data and Architecture

- Add an activity event model with an ID, entity type and ID, entity name,
  action, actor name, occurrence timestamp, optional changed field names, and a
  sample marker.
- Add one root-provided activity log service in `core` that owns the in-memory
  event collection and exposes it for display and synchronous recording.
- Record events from existing feature write paths only after their operations
  succeed: the asset mock data source, people service, locations service, and
  maintenance service. Validation failures and failed writes must not create
  events. Keep logging out of read methods and avoid duplicate events for
  related updates, such as synchronizing a person's name onto assigned assets.
- Keep feed filtering, sorting, and pagination in the activity feature or its
  service, following existing feature patterns.
- Use the currently displayed mock profile name, `Nour Salah`, as the actor;
  this does not add authentication or claim to identify a real user.

## Behavior and Boundaries

- Session events exist only in memory and disappear when the application is
  reloaded. Do not add local storage, an API contract, or persistence.
- Sample entries are illustrative, visibly labeled, and not represented as
  recovered historical changes.
- Store event metadata and changed field names only; never include previous or
  updated field values.
- Do not log reads, failed writes, or unsupported deletion actions.
- Do not add export, comments, notifications, permissions, retention controls,
  or changes to existing feature workflows.

## Testing

- Verify route registration, navigation, and Activity breadcrumb resolution.
- Verify new events are recorded once for successful create/update operations
  in each supported feature and successful location deletion.
- Verify invalid and failed operations do not add events, and person-name
  synchronization does not emit duplicate asset events.
- Verify newest-first ordering, search, entity/action filters, pagination, and
  correct feature links.
- Verify sample and current-session events are distinguishable, update events
  expose changed field names but no field values, and the empty/no-results
  states render correctly.
- Verify English/Arabic labels and RTL/LTR layout, then run focused tests and
  the Angular production build.

## Deferred

Persistent audit history, authenticated actor identity, backend integration,
automatic retention, export, previous/new value diffs, and other features'
deletion actions require separate product and backend decisions.
