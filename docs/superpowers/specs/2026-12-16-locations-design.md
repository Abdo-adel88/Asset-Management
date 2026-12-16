# Locations Feature Design

## Status

Proposed MVP design, based on the existing city-only location values and the
user being unavailable to answer the scope question. Review this specification
before implementation.

## Goal

Provide one managed catalog of organization locations so assets and employees
use consistent location records instead of independently entered text.

## Current Context

- Assets store a free-form `location` string. Asset filters and Dashboard
  distributions currently use values such as `Cairo`, `Alexandria`, and
  `New Cairo`.
- People also store a free-form `location` string. The People form currently
  accepts arbitrary text.
- Asset form and filter options are hard-coded separately.
- The shell's Locations navigation item is not yet routed.
- The app uses standalone, lazy-loaded Angular features, PrimeNG components,
  mock data sources, and Transloco English/Arabic dictionaries.

## Scope

### Locations directory

- Add a lazy-loaded `/locations` route and connect the shell navigation item.
- Display a searchable directory with location name, assigned-asset count,
  employee count (including inactive employees), and row actions.
- Seed the mock catalog with stable IDs for Cairo, Alexandria, and New Cairo.
- Support creating and renaming locations.
- Normalize names by trimming whitespace; reject empty or case-insensitive
  duplicate names.
- Allow deleting a location only when it has no linked assets or employees.
  Show a clear, localized reason when deletion is blocked.
- Include loading, retryable error, empty-catalog, and no-search-results states.
- Use the existing app shell, PrimeNG table/dialog/form patterns, design tokens,
  and Arabic RTL/LTR behavior.

### Asset and employee integration

- Give each location a stable ID and replace free-form asset/person location
  values in the mock models with location references.
- Keep seeded assets and people linked to the equivalent seeded location.
- Replace hard-coded asset location options and free-text employee location
  entry with selections from the shared catalog.
- Show current location names (not IDs) throughout asset and People views,
  details, and forms.
- Use location IDs in asset filters and Dashboard links, resolving all displayed
  names through the catalog. Keep old `location=<name>` asset URLs working by
  resolving a matching catalog name to its ID when reading query parameters.
- Renaming a location changes its displayed name everywhere without rewriting
  each linked asset/person. Stable IDs preserve those relationships.

## Data and Service Design

- Define a `Location` record with a stable `id` and `name`.
- Keep location CRUD in a mock location data source and an injected
  `LocationsService`, following the existing Assets and People feature
  conventions.
- The service provides directory rows by joining catalog locations with current
  assets and people to compute usage counts. It owns normalized-name validation
  and the in-use deletion guard.
- Asset and People data sources retain only location IDs; display names are
  resolved at feature/view boundaries. Avoid circular dependencies: the
  LocationsService may read the asset and people sources, while those sources
  must not depend on LocationsService.
- No backend API or persistent-database contract is introduced in this MVP.

## UX and Error Handling

- The directory is the primary page; create/edit uses the existing modal form
  pattern and delete requires confirmation.
- Deletion is rejected if either the asset count or employee count is non-zero.
- Validation and data-source errors remain visible; saving must not discard
  entered form values on failure.
- Location selection controls must handle an empty catalog explicitly, rather
  than silently allowing unlinked text values.
- Keep semantic labels and keyboard-operable controls; localize all new UI
  strings in English and Arabic.

## Out of Scope

- Multi-level sites, buildings, floors, rooms, maps, geocoding, addresses, and
  contact/manager metadata.
- Asset transfers, assignment history, and location activity logs.
- Location permissions, backend authorization, API integration, and reporting.
- Deactivating locations; unused locations may be deleted, while used locations
  remain protected from deletion.

## Acceptance Criteria

1. `/locations` loads from the shell navigation and has a route-aware breadcrumb.
2. The seeded directory lists Cairo, Alexandria, and New Cairo with accurate
   asset/employee counts.
3. Search, create, rename, duplicate-name rejection, and empty states work.
4. An unused location can be deleted; a location referenced by either an asset
   or a person cannot be deleted and the reason is announced clearly.
5. Asset and People forms offer catalog locations and persist their stable IDs.
6. Asset, People, and Dashboard location labels remain readable; ID-based
   filters work, and existing `location=<name>` links still return the expected
   asset records.
7. English LTR and Arabic RTL layouts work, and relevant tests plus the Angular
   build pass.
