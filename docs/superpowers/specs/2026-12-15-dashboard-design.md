# Dashboard Design

## Summary

Build the first operational Dashboard slice for AssetFlow as an asset-derived command page.
The Dashboard will use the existing `ASSET_DATA_SOURCE` and mock assets. It will not invent
maintenance, people, location, or activity records that are not supported by the current data
model.

## Approved Scope

### Asset Overview

Display five real metrics:

- Total Assets
- In Use (assets with status `assigned`)
- Available
- Under Maintenance
- Out of Service (`lost` plus `retired`)

Metric cards must be clickable when they can filter the existing Assets page. Total clears the
status filter, while the other cards apply their matching status filter. Out of Service applies
both `lost` and `retired` statuses where the Assets page supports a status array.

### Needs Attention

Derive actionable items only from fields that exist on `Asset`:

- Damaged assets
- Assets in maintenance
- Available assets that are unassigned
- Assets whose warranty expires within the next 90 days
- Lost assets

Each item shows the asset name/tag, a concise explanation, and a link to the asset detail page.
Avoid duplicate item records by representing an asset with the highest-priority attention reason
it has. Priority order is:

1. Lost
2. Maintenance
3. Damaged
4. Warranty expiring within 90 days
5. Available and unassigned

The 90-day boundary is relative to the dashboard's mock/current date and must be displayed in
the item context.

### Asset Utilization

Show `assigned / total` as the utilization percentage. Available, maintenance, lost, and retired
assets are excluded from the in-use numerator. Do not report underutilized assets because the
existing model has no reliable utilization definition.

### Asset Distribution

Show three supported distribution views:

- Location
- Category
- Department

Each dimension lists label, count, and share of all assets. Clicking a distribution row should
navigate to the Assets page with its matching filter.

### Action Shortcut

Provide an Add Asset shortcut that opens or navigates to the existing asset creation workflow.
The shortcut navigates to `/assets?add=true`; the Assets list translates that route state into
the existing create dialog. Do not show unsupported shortcuts for people, locations, or
maintenance until those features exist.

## Architecture

- Add a lazy-loaded `dashboard` feature route at `/dashboard`.
- Add `Dashboard` as a standalone component.
- Add a small Dashboard service to derive view models from assets.
- Use `ASSET_DATA_SOURCE.getAssets` or `getSummary` for existing data access.
- Keep all feature-specific business calculations in the Dashboard service.
- Keep rendering and local loading state in the Dashboard component.
- Reuse existing shell navigation and design tokens.

## Navigation

- Replace the placeholder Dashboard sidebar link with `routerLink="/dashboard"`.
- Make the existing Assets, Dashboard, and topbar breadcrumbs coherent.
- Add the dashboard route before the wildcard redirect.
- Metric and distribution navigation should preserve a matching Assets filter only for supported
  fields.

## States

- Show a loading state while data is requested.
- Show an error state with retry if asset data fails.
- Show a clear empty state if no assets exist.
- Show an attention empty state if no actionable items exist.

## Responsive and Localization

- Use the existing CSS variables and design-system spacing.
- Support desktop, tablet, and mobile layouts.
- Support English LTR and Arabic RTL.
- Format percentages and dates through the existing locale behavior.
- Use text plus semantic colors for statuses.

## Testing

Verify with the smallest relevant Angular build and route tests:

- `/dashboard` loads successfully.
- Summary counts match the full mock asset dataset.
- Utilization equals assigned assets divided by total assets.
- Attention items are deduplicated and prioritized.
- Lost assets are included in out-of-service and attention.
- Asset links and supported metric filters navigate correctly.
- Loading, error, and empty states behave correctly.
- RTL and mobile layouts do not clip the dashboard.

## Deferred

People, locations, maintenance, activity, and reports remain separate features. Dashboard
maintenance and activity sections will remain deferred until real mock or backend data exists.
