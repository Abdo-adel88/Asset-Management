# Locations Directory Layout Design

## Goal

Use the available desktop space on the Locations page more effectively by
constraining the directory width and placing useful location totals beside it.

## Recommended Design

Keep the existing page header and Add Location action unchanged. Center the
directory content in a container with a maximum width of about 1280px. On wide
screens, use a two-column layout: the searchable locations directory takes
roughly two thirds of the width, and a compact Locations Summary card takes the
remaining third.

The summary displays the number of locations, assigned assets, and people in
the current directory results. Derive these values from the same rows displayed
by the table so they stay consistent with the search. Do not add a chart or a
new data source.

On narrow screens, stack the summary and directory vertically, preserving
readable table scrolling and existing row actions.

## States and Localization

- Preserve the directory's existing loading, error, empty-catalog, and
  no-results states.
- Do not show totals from stale rows while a request is loading or has failed.
- When a successful search has no matches, show zero totals in the summary.
- Localize the summary labels in English and Arabic and preserve RTL behavior.
- Keep all existing create, edit, delete, and search behavior unchanged.

## Out of Scope

- New location analytics, charts, sorting, or filtering controls.
- Changes to the directory service or data model.
- Changes to the page header or location CRUD flows.

## Acceptance Criteria

1. On a wide viewport, the table is no longer stretched across the full page;
   the directory and summary sit side by side within a centered max-width
   container.
2. The summary totals match the visible search results and update with search.
3. Loading and error states do not present stale or misleading totals.
4. On narrow viewports, the layout stacks without horizontal page overflow;
   the table may scroll horizontally as it does today.
5. English LTR and Arabic RTL layouts remain readable, with localized summary
   labels.
