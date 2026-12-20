# Maintenance Work Orders Design

## Summary

Add a mock-backed Maintenance page for creating and managing work orders linked to
existing assets. This is a focused first maintenance workflow, not a maintenance
management system with technician assignment, history, or backend integration.

## Scope

- Add a lazy-loaded `/maintenance` route and connect the Operations navigation item.
- Show a searchable work-order table with filters for status and priority.
- Show full-dataset summary counts for all, open, in-progress, and completed work orders.
- Support creating and editing a work order in a modal reactive form.
- Populate the work-order asset selector from the full existing asset catalog, not only assets
  already linked to work orders.
- Identify changed fields before updating an existing work order and show success feedback after
  saves. Confirm status changes before persisting them.
- Support statuses `open`, `inProgress`, `completed`, and `cancelled`, and priorities
  `low`, `medium`, `high`, and `urgent`.
- Require an asset, issue title, description, priority, and reported date. Scheduled date and
  resolution note are optional; resolution note is editable for completed work.
- Link each work order to an existing asset and show its asset tag and name in the list.
- Provide loading, retryable error, empty-catalog, no-filter-results, validation, and save-error
  states. Preserve form values after failed saves.
- Localize new UI copy in English and Arabic and preserve responsive RTL/LTR behavior.

## Data and Architecture

- Add `MaintenanceWorkOrder`, status, priority, and query types under
  `features/maintenance/models`.
- Add a `MaintenanceDataSource` injection token with a deterministic in-memory mock source.
- Add a `MaintenanceService` that composes work orders with existing asset records for display,
  provides the asset options for the form, validates references, and exposes list/create/update
  operations.
- Keep loading and dialog state in the page component; keep filtering, joining, and validation
  in the service/data-source layer, following existing feature patterns.
- Do not add a backend contract or dependency.

## Behavior and Boundaries

- Work-order lifecycle state is independent of `Asset.status`. Creating, editing, or completing
  an order must not implicitly change asset availability.
- Work orders do not assign technicians or employees and do not claim to represent maintenance
  history beyond the current records.
- No delete, export, reporting, activity feed, or dedicated work-order details route is included.
- Frontend controls are not authorization; backend authorization remains necessary if a backend
  is introduced.

## Testing

- Verify `/maintenance` route registration and navigation before the wildcard route.
- Verify seeded work orders resolve their asset tag/name and filtering combines search, status,
  and priority correctly.
- Verify create/update behavior, required-field validation, invalid asset references, and
  duplicate-safe stable IDs in the mock source.
- Verify load/retry, empty, no-results, and failed-save states; failed saves retain user input.
- Verify English/Arabic labels and existing asset status remain unchanged after work-order
  operations.
- Run focused tests and the Angular production build.

## Deferred

Technician assignment, work-order history, comments/attachments, notifications, automatic asset
status transitions, preventive maintenance scheduling, permissions beyond existing UI patterns,
and API integration require separate product and backend decisions.
