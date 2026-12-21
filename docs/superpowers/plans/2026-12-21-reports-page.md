# Reports Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a responsive bilingual inventory Reports page backed by existing asset data.

**Architecture:** Reuse `DashboardService.getDashboard()` and derive filtered rows and breakdowns in the Reports page. Use native Angular state and CSS bars; add no chart or export dependency.

**Tech Stack:** Angular 22, TypeScript 6, RxJS, Transloco, PrimeNG, Vitest.

## Global Constraints

- This is a read-only frontend report over current mock records.
- No backend, export/download, saved reports, date-range controls, or metrics implying complete financial data.
- Add no dependencies; retain Arabic RTL and English LTR behavior.

---

## File Map

- Create `asset-management/src/app/features/reports/reports.routes.ts` and `pages/reports/reports.{ts,html,scss,spec.ts}`.
- Modify `asset-management/src/app/app.routes.ts`, `app.ts`, and `app.breadcrumb.spec.ts`.
- Modify `asset-management/public/i18n/en.json` and `ar.json`.

## Task 1: Implement the Reports page and wire the app

**Interfaces:**
- Consume `DashboardService.getDashboard(): Observable<DashboardView>`.
- Keep `search`, `status`, `category`, and `location` local to the page.
- `filteredAssets` is the current filtered asset list; summary and status/category/location/department breakdowns derive from that same list.
- Asset rows link to `/assets/:id`; breakdown selection sets the matching filter.

- [ ] **Step 1: Add failing tests** in `reports.spec.ts` for full/filtered counts, combined search and filters, distribution recalculation, empty/no-results, and detail links. Add breadcrumb expectation for `/reports`; assert route is lazy-loaded.
- [ ] **Step 2: Run focused tests and confirm failure.**

Run from `D:\Asset-Management\asset-management`:

```powershell
.\node_modules\.bin\ng.cmd test --watch=false --include=src/app/features/reports/pages/reports/reports.spec.ts --include=src/app/app.breadcrumb.spec.ts --include=src/app/app.routes.spec.ts
```

Expected: FAIL because Reports is not registered.

- [ ] **Step 3: Implement the page.** Load the dashboard once; expose loading/error/retry and empty/no-results states. Filter by case-insensitive trimmed search over asset name/tag/serial/assigned employee, status, category, and location ID. Derive counts and CSS-bar breakdowns from filtered assets. Use the existing location distribution to map location IDs to names. Reset table pagination on filter changes. Do not copy dashboard data-access logic or expose unsupported actions.
- [ ] **Step 4: Add the lazy route, navigation, breadcrumb, and English/Arabic labels.** Make Reports navigation active and close the mobile nav on click, following Activity.
- [ ] **Step 5: Run the focused command and confirm it passes.** Expected: the new Reports and routing tests pass.
- [ ] **Step 6: Run the full suite and build.**

```powershell
.\node_modules\.bin\ng.cmd test --watch=false
.\node_modules\.bin\ng.cmd build
```

Expected: all tests pass and build exits successfully; note any existing bundle-budget warning.

- [ ] **Step 7: Verify Arabic RTL and narrow layout** at 375px; confirm no horizontal overflow.
- [ ] **Step 8: Commit the feature.**

```powershell
git add src/app/features/reports src/app/app.routes.ts src/app/app.ts src/app/app.breadcrumb.spec.ts src/app/app.routes.spec.ts public/i18n/en.json public/i18n/ar.json
git commit -m "feat(reports): add inventory reports page" -m "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
```
