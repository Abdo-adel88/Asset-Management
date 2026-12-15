# Asset Management MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans for task execution.

**Goal:** Build the Asset Management Angular MVP with PrimeNG and mock data.

**Architecture:** Standalone Angular feature modules, a mock asset data source behind an interface, lazy routes, reactive inventory/details/forms, and responsive PrimeNG UI.

**Tech Stack:** Angular 22, TypeScript 6, PrimeNG 22.1.6, PrimeIcons 7, PrimeUIX Themes 2, RxJS 7.8, pnpm, SCSS.

## Global Constraints

- Node.js 26.x LTS, Angular 22.x, and TypeScript 6.0.x
- PrimeNG major version must match Angular major version
- Standalone components and lazy routing
- Mock client-side data only
- No import/export or V2/V3 features
- Frontend permissions simulate visibility only
- Preserve RTL/LTR and accessibility behavior

---

### Task 1: Scaffold and Verify Workspace

**Files:**

- Create: `asset-management/package.json`
- Create: `asset-management/pnpm-lock.yaml`
- Modify: `asset-management/src/app/app.config.ts`
- Modify: `asset-management/src/app/app.routes.ts`

- [ ] Run the Angular CLI generator.
- [ ] Install PrimeNG, PrimeIcons, and PrimeUIX Themes with pnpm.
- [ ] Configure the project and verify Node, pnpm, Angular, and installed package versions.
- [ ] Run `pnpm build` and confirm it succeeds.

### Task 2: Create Asset Domain and Mock Data Source

**Files:**

- Create: `asset-management/src/app/features/assets/models/asset.model.ts`
- Create: `asset-management/src/app/features/assets/services/asset-data-source.ts`
- Create: `asset-management/src/app/features/assets/services/mock-asset-data-source.ts`

- [ ] Define asset, status, condition, filter, and paginated-result interfaces.
- [ ] Implement mock assets and client-side search/filter/sort/pagination.
- [ ] Implement summary counts and duplicate asset-tag validation.
- [ ] Run a focused build after the models and service compile.

### Task 3: Build Asset Inventory Page

**Files:**

- Create: `asset-management/src/app/features/assets/pages/assets-list/assets-list.ts`
- Create: `asset-management/src/app/features/assets/pages/assets-list/assets-list.html`
- Create: `asset-management/src/app/features/assets/pages/assets-list/assets-list.scss`
- Create: `asset-management/src/app/features/assets/assets.routes.ts`

- [ ] Add lazy assets route and shell navigation.
- [ ] Build summary cards and status-filter card interactions.
- [ ] Build search and multi-category filters.
- [ ] Build sorting and pagination.
- [ ] Add loading, empty, error, and retry states.
- [ ] Run the build and route smoke check.

### Task 4: Build Asset Details

**Files:**

- Create: `asset-management/src/app/features/assets/pages/asset-details/asset-details.ts`
- Create: `asset-management/src/app/features/assets/pages/asset-details/asset-details.html`
- Create: `asset-management/src/app/features/assets/pages/asset-details/asset-details.scss`

- [ ] Add asset details route.
- [ ] Display general, ownership, location, financial, and lifecycle sections.
- [ ] Keep unsupported lifecycle details out of MVP.
- [ ] Add edit and basic status actions according to the mock role.
- [ ] Run the build and route smoke check.

### Task 5: Build Create and Edit Forms

**Files:**

- Create: `asset-management/src/app/features/assets/pages/asset-form/asset-form.ts`
- Create: `asset-management/src/app/features/assets/pages/asset-form/asset-form.html`
- Create: `asset-management/src/app/features/assets/pages/asset-form/asset-form.scss`

- [ ] Build a reactive create/edit form.
- [ ] Validate required fields, purchase date, and unique asset tags.
- [ ] Preserve values after validation/save errors.
- [ ] Reset dirty/touched only after successful save.
- [ ] Run build and verify create/edit flows in the browser.

### Task 6: Responsive and RTL/LTR Verification

**Files:**

- Modify: asset styles and app shell styles as needed

- [ ] Verify desktop and mobile layouts.
- [ ] Verify Arabic RTL and English LTR directions.
- [ ] Verify keyboard focus and confirmation dialogs.
- [ ] Run final build and inspect key routes/states.
