---
name: angular-asset-management
description: "Use when creating or implementing the Asset Management Angular workspace, MVP asset inventory, PrimeNG admin UI, mock asset services, RTL/LTR layouts, or acceptance checks for Angular 22 enterprise assets."
argument-hint: "Describe the asset feature, page, or setup step to implement"
user-invocable: true
disable-model-invocation: false
---

# Angular Asset Management

## Overview

Build the **WhiteMatter Asset Management** frontend as a company-oriented Angular application. Prioritize the MVP: inventory, search, filters, sorting, pagination, asset details, create/edit, basic status management, and loading, empty, and error states.

Use this skill for Angular setup and asset-feature implementation. Do not expand scope into backend contracts or unapproved V2/V3 features unless explicitly requested.

## Stack Rules

- Node.js 26.x LTS and Angular 22.x CLI/core.
- TypeScript 6.0.x.
- PrimeNG 22.1.6, PrimeIcons 7.x, and PrimeUIX Themes 2.x.
- RxJS 7.8.x and pnpm.
- Standalone components, Angular Router, lazy loading, reactive forms, HttpClient, functional interceptors, and route guards.
- SCSS and CSS variables for styling; Flexbox and Grid for layout.
- PrimeNG Aura theme with PrimeIcons.
- Angular signals only for simple local state.
- Do not add Tailwind or another UI library.
- Keep major versions aligned. Verify package compatibility after installation.

## Setup Workflow

1. Create the standalone project:

   ```powershell
   pnpm dlx @angular/cli@22 new asset-management --standalone --routing --style=scss
   cd asset-management
   pnpm add primeng@22 primeicons @primeuix/themes rxjs@7.8
   ```

2. Verify the runtime and exact installed versions:

   ```powershell
   node -v
   pnpm -v
   ng version
   pnpm list @angular/core @angular/cli typescript primeng rxjs
   ```

3. Record the exact installed versions in `pnpm-lock.yaml` and package manifests. Do not assume a patch version is compatible.

4. Configure the Aura theme and PrimeNG providers using the APIs supported by the installed Angular and PrimeNG major versions.

## Architecture Workflow

Create a feature-based structure. Keep the default app shell separate from the assets feature.

```text
src/app/
  core/       # Shell, guards, interceptors, shared types
  shared/     # Reusable standalone components and pipes
  features/
    assets/
      pages/
      components/
      services/
      models/
      assets.routes.ts
```

- Put asset data access and mock behavior in services.
- Put rendering and local interaction state in components.
- Keep components small and move repeated table, filter, form, and state patterns into shared components only when reuse is real.
- Use interfaces for asset records, filter state, pagination, and API responses.
- Do not invent backend fields or API contracts. Use a clearly labeled mock model in the MVP.

## MVP Implementation Order

Implement in this order:

1. Asset routes and shell navigation.
2. Asset list page with summary cards and table.
3. Search, category/status/criticality/location/department/condition/warranty filters.
4. Sorting and page-size pagination.
5. Loading, empty, and error states.
6. Asset details page.
7. Create and edit reactive forms.
8. Basic status changes and confirmation dialogs.
9. Permission-aware action visibility.
10. RTL/LTR and responsive verification.

Do not implement assignment, maintenance, transfer, retirement, import, export, activity history, or advanced reports in MVP unless the request explicitly promotes them to scope.

### MVP Scope Clarification

- Import and Export are not implemented in MVP.
- Hide unsupported actions instead of showing non-functional buttons.
- Assignment, maintenance, transfer, retirement, and activity history remain outside MVP.

## Asset Inventory Requirements

The inventory page must include:

- Title **Assets** and description **Manage and monitor your organization's assets.**
- **Add Asset** action. Hide Import and Export actions because they are outside MVP.
- Summary cards for Total, Available, Assigned, Under Maintenance, and Retired.
- Card clicks that apply the matching status filter.
- Search across asset name, asset tag, serial number, and assigned employee.
- Live search that preserves the other filters.
- A clear empty-result message and Clear Filters action.
- Multiple filters, removable active filter chips, and Clear All.
- Sorting by name, purchase date, warranty expiry, criticality, and created date.
- Page sizes of 10, 25, and 50.
- Total results and page navigation while preserving search and filters.

### Search and Filters Behavior

- Trim leading/trailing spaces and perform case-insensitive search.
- Reset pagination to the first page whenever the search query changes.
- Preserve active filters when updating search.
- Combine different filter categories using AND logic.
- Combine multiple selected values within the same filter using OR logic.
- Removing one filter must preserve every remaining filter.
- Clearing all filters must also clear the search query.

### Summary Cards Behavior

- Summary counts represent the full asset dataset, independent of the current table filters.
- Clicking a summary card applies its corresponding status filter.
- Updating table results must not change the global summary counts.
- The Total card clears the status filter.

Recommended MVP table columns: Asset Tag, Asset Name, Category, Serial Number, Assigned To, Location, Criticality, Status, Condition, Warranty Expiry, and Actions. Let users choose extra columns only if the implementation remains stable and low-risk.

## Form Rules

Required fields:

- Asset Name
- Asset Tag
- Category
- Manufacturer
- Serial Number
- Purchase Date
- Location
- Status

Validate:

- Asset Tag is unique.
- Serial Number handling follows the mock policy, not an assumed backend rule.
- Purchase Date is not in the future for normal purchases.
- Required fields are not empty.
- Save does not lose unsaved form state after an API or mock-service error.
- An asset with an assigned status is not offered as available.

Use a reactive form and show field-level plus form-level errors. Identify changed fields before update and provide success feedback.

### Form State

- Preserve user-entered values after validation or save errors.
- Reset dirty and touched states only after a successful save.
- Prevent duplicate Asset Tags in the mock service.

## UX and State Rules

- Show a loading state while data is requested.
- Show a clear empty state when no asset exists and when filters remove all results.
- Show a retryable error state for failed requests.
- Use confirmation dialogs for destructive or status-changing operations.
- Use semantic status and condition colors with visible text, not color alone.
- Use the same component behavior in Arabic RTL and English LTR.
- Format dates, numbers, and currencies according to locale.
- Keep keyboard navigation and dialog focus behavior accessible.
- Ensure the table and filters remain usable on mobile and desktop.

## Mock Data and Permissions

Start with mock assets and mock services. Use a mock employee list only where assignment fields are required. Keep permission checks in the UI for discoverability, but state clearly that backend authorization is mandatory.

### Mock Data Behavior

- Use client-side search, filtering, sorting, and pagination for the mock dataset.
- Keep the data-access interface separate so it can later be replaced with HttpClient.
- Do not introduce server-side pagination or API assumptions before the backend contract exists.

### Permission Simulation

- Use a clearly defined mock current-user role.
- Apply role-based visibility to UI actions.
- Never treat frontend visibility as actual authorization.

At minimum, represent these status values:

- `available`
- `assigned`
- `maintenance`
- `lost`
- `retired`

At minimum, represent these condition values:

- `new`
- `good`
- `fair`
- `damaged`

## Test and Completion Checks

Before completing a feature, verify:

- The app builds and the relevant route loads.
- Search works for name, tag, serial number, and employee.
- At least two filters combine correctly.
- Removing one filter does not clear the others.
- Sorting and pagination preserve active search and filters.
- Create validates and rejects duplicate tags in the mock service.
- Edit retains changes when validation or save fails.
- Loading, empty, and error states are visible and actionable.
- Summary counts match the filtered mock dataset where applicable.
- Buttons respect the active role or are deliberately disabled with permission feedback.
- Arabic RTL and English LTR layouts have no clipped labels or broken controls.
- No unsupported dependency, UI framework, or backend assumption was introduced.

## Completion Output

Finish with:

1. A concise summary of changed routes, components, services, and models.
2. The exact commands run and their outcomes.
3. Remaining blockers or backend decisions that were intentionally deferred.
4. Verification evidence for build, route, and key state behavior.
