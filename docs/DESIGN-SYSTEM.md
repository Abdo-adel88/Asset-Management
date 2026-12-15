# WhiteMatter Asset Management Design System

## Visual Direction

The product uses a restrained operations-oriented identity: a deep enterprise green for primary actions and selection, cool blue-gray for secondary context, and neutral surfaces for information density. Status colors communicate lifecycle state, while criticality uses an independent severity scale.

## Core Color Tokens

- `--brand-primary`: `#176b52` for primary actions and active state
- `--brand-primary-hover`: `#125743`
- `--brand-primary-soft`: `#e7f2ed`
- `--brand-secondary`: `#36566b`
- `--brand-secondary-soft`: `#e8eef2`
- `--app-bg`: `#f3f5f5`
- `--sidebar-bg`: `#fbfcfc`
- `--surface`: `#ffffff`
- `--surface-raised`: `#ffffff`
- `--surface-muted`: `#edf1f0`
- `--text-primary`: `#17201d`
- `--text-secondary`: `#4d5c57`
- `--text-tertiary`: `#718079`
- `--border`: `#dde5e1`
- `--border-strong`: `#ccd6d1`

## Semantic Colors

- Success: `#237a57` / soft `#e7f3ed`
- Warning: `#9a671d` / soft `#fbf0dc`
- Danger: `#b4483f` / soft `#f9eae7`
- Information: `#3e6c82` / soft `#e8f0f3`

## Asset Semantics

Status and criticality are deliberately separate:

- Available: success green
- Assigned: information blue
- Maintenance: warning amber
- Lost: danger red
- Retired: neutral
- Critical: red
- High: amber
- Medium: blue
- Low: muted neutral

## Typography

- UI font: Segoe UI, Arial
- Arabic font: Segoe UI, Tahoma, Arial
- Page title: 24px / 1.2 / 750
- Section title: 14px / 750
- Body: 14px
- Table: 13px
- Labels and metadata: 11-12px
- Numeric values use tabular visual weight and remain prominent without oversized display treatment

## Spacing and Layout

- Spacing scale: 4, 8, 12, 16, 20, 24, 32px
- Page gutter: 24px desktop, 16px mobile
- Sidebar width: 236px
- Top header: 64px
- Page header: 112px desktop, 96px mobile
- Table row: 56px
- Table header: 42px

## Shape and Elevation

- Small radius: 4px
- Medium radius: 6px
- Panel radius: 8px
- Dialog elevation: 16px 44px soft depth
- Component elevation is limited to overlays and dialogs; operational surfaces use borders.

## Component Standards

- Primary actions use brand green.
- Secondary actions use text and neutral surfaces.
- Inputs use 40px height.
- Status badges are compact, text-labelled pills.
- Tables use compact 56px rows and neutral borders.
- Dialogs remain modal, constrained, scrollable, and keyboard dismissible.
- Loading and empty states use the shared surface and text hierarchy.
- RTL is enabled document-wide through `dir` and `lang`.
