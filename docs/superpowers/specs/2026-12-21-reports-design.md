# Reports Page Design

## Goal

Add a useful, mock-backed Reports page to the existing asset-management app.

## Scope

- Add a lazy `/reports` route and wire Reports navigation and breadcrumb.
- Show an inventory overview and status, category, location, and department breakdowns.
- Support search plus status, category, and location filters; update the summary and breakdowns to reflect the filtered dataset.
- Show a paginated asset table with links to asset details.
- Localize English/Arabic and preserve responsive RTL/LTR behavior.

## Architecture

Reuse `DashboardService.getDashboard()` as the single source of the full asset dataset and existing location joins. Compute report filters and aggregates in the Reports page using local signals/computed values. Render breakdowns with CSS bars and existing design tokens; do not add chart dependencies or duplicate data access.

## Boundaries

This is a read-only frontend report over current mock records. No backend, export/download, saved reports, date-range controls, or new metrics that imply complete financial data.

## Verification

Test route and breadcrumb wiring, combined filters, filtered totals/distributions, asset-detail links, and empty/no-results states. Run focused tests, the full Angular test suite, and production build; verify Arabic RTL and a narrow viewport.
