# 06 — Information Architecture

**Product:** STOCKFLOW ERP  
**Tagline:** Intelligent Inventory. Seamless Operations.  
**Context:** Frontend-only enterprise Inventory & Warehouse ERP (React / TypeScript / Vite / Zustand persist) · INR · GST · Indian operational context

This document defines the site map, navigation tree, URL structure, breadcrumbs, deep linking, role-based menu visibility, command palette, and global search for STOCKFLOW ERP.

---

## 1. Site Map Overview

```
STOCKFLOW ERP
├── Public (unauthenticated)
│   ├── Landing
│   ├── Login
│   ├── Demo Select
│   ├── Forgot Password
│   ├── Reset Password
│   ├── Two-Factor Authentication (2FA)
│   ├── Access Denied
│   └── Session Expired
│
└── Authenticated App (shell: sidebar + topbar)
    ├── Overview
    ├── Products
    ├── Inventory
    ├── Warehouses
    ├── Stock Transfers
    ├── Procurement
    ├── Suppliers
    ├── Sales Orders
    ├── Customers
    ├── Returns
    ├── Batch & Serial Tracking
    ├── Barcode Operations
    ├── Finance
    ├── Reports
    ├── Notifications
    ├── Users & Teams
    ├── Audit Logs
    └── Settings
```

---

## 2. Public Routes

| Route | Path | Purpose | Notes |
|-------|------|---------|-------|
| Landing | `/` | Marketing / product overview | CTA → Login or Demo |
| Login | `/login` | Email + password authentication | Redirect if already authenticated |
| Demo Select | `/demo` | Choose demo persona / company seed | Preloads role + demo dataset |
| Forgot Password | `/forgot-password` | Request reset link (simulated) | No real email; toast + fake token flow |
| Reset Password | `/reset-password` | Set new password via token query | `?token=` required; demo-only |
| 2FA | `/2fa` | OTP / authenticator challenge | Required when user has `mfaEnabled` |
| Access Denied | `/access-denied` | Insufficient permission | Link back to last safe route / Overview |
| Session Expired | `/session-expired` | Idle / expired session | CTA → Login; clear ephemeral session |

**Public layout rules**
- No app sidebar.
- Minimal top chrome: logo + optional “Back to home”.
- Authenticated users hitting public auth pages redirect to `/app` (or intended deep link).

---

## 3. Authenticated App Shell

**Base path:** `/app`

**Shell regions**
1. **Sidebar** — primary navigation (collapsible).
2. **Topbar** — breadcrumbs, global search, command palette trigger, notifications bell, user menu, theme toggle.
3. **Main content** — routed page outlet.
4. **Optional right drawer** — notifications / quick detail (non-route overlays).

### 3.1 Sidebar Navigation Tree (with nested routes)

```
Overview
  └─ /app                          Dashboard / KPIs

Products
  ├─ /app/products                 Product list
  ├─ /app/products/new             Create product
  ├─ /app/products/:productId      Product detail
  ├─ /app/products/:productId/edit Edit product
  ├─ /app/categories               Categories
  ├─ /app/brands                   Brands
  └─ /app/uom                      Units of measure

Inventory
  ├─ /app/inventory                Stock balances (by warehouse/location)
  ├─ /app/inventory/adjustments    Adjustment list
  ├─ /app/inventory/adjustments/new
  ├─ /app/inventory/adjustments/:adjustmentId
  ├─ /app/inventory/cycle-counts   Cycle count sessions
  ├─ /app/inventory/cycle-counts/:countId
  ├─ /app/inventory/ledger         Stock ledger / movements
  └─ /app/inventory/valuation      Valuation (FIFO / W.Avg simulation)

Warehouses
  ├─ /app/warehouses               Warehouse list
  ├─ /app/warehouses/new
  ├─ /app/warehouses/:warehouseId
  ├─ /app/warehouses/:warehouseId/zones
  ├─ /app/locations                Location browser (aisle/rack/shelf/bin)
  └─ /app/locations/:locationId

Stock Transfers
  ├─ /app/transfers                Transfer list
  ├─ /app/transfers/new
  └─ /app/transfers/:transferId

Procurement
  ├─ /app/procurement/requisitions
  ├─ /app/procurement/requisitions/new
  ├─ /app/procurement/requisitions/:prId
  ├─ /app/procurement/orders       Purchase orders
  ├─ /app/procurement/orders/new
  ├─ /app/procurement/orders/:poId
  ├─ /app/procurement/receipts     Goods receipts (GRN)
  ├─ /app/procurement/receipts/new
  ├─ /app/procurement/receipts/:grnId
  └─ /app/procurement/invoices     Supplier invoices

Suppliers
  ├─ /app/suppliers
  ├─ /app/suppliers/new
  └─ /app/suppliers/:supplierId

Sales Orders
  ├─ /app/sales/orders
  ├─ /app/sales/orders/new
  ├─ /app/sales/orders/:soId
  ├─ /app/sales/shipments
  └─ /app/sales/shipments/:shipmentId

Customers
  ├─ /app/customers
  ├─ /app/customers/new
  └─ /app/customers/:customerId

Returns
  ├─ /app/returns                  All returns (customer + supplier)
  ├─ /app/returns/new
  └─ /app/returns/:returnId

Batch & Serial Tracking
  ├─ /app/batches
  ├─ /app/batches/:batchId
  ├─ /app/serials
  └─ /app/serials/:serialId

Barcode Operations
  ├─ /app/barcode                  Scan console (simulation)
  ├─ /app/barcode/labels           Label print queue (PDF mock)
  └─ /app/barcode/history          Recent scan events

Finance
  ├─ /app/finance                  Finance overview
  ├─ /app/finance/invoices         Sales invoices
  ├─ /app/finance/invoices/:invoiceId
  ├─ /app/finance/payments
  ├─ /app/finance/tax              GST / Tax config view
  └─ /app/finance/aging            Receivables / payables aging (demo)

Reports
  ├─ /app/reports                  Report catalog
  ├─ /app/reports/:reportKey       Report runner
  └─ /app/reports/exports          Export history (client-side)

Notifications
  └─ /app/notifications

Users & Teams
  ├─ /app/users
  ├─ /app/users/:userId
  ├─ /app/roles
  └─ /app/roles/:roleId

Audit Logs
  └─ /app/audit

Settings
  ├─ /app/settings                 Settings hub
  ├─ /app/settings/company         Company profile
  ├─ /app/settings/tax             Tax / GST
  ├─ /app/settings/inventory       Inventory rules
  ├─ /app/settings/notifications   Notification preferences
  ├─ /app/settings/security        Password / 2FA (demo)
  ├─ /app/settings/demo            Demo data reset
  └─ /app/settings/appearance      Theme / density
```

### 3.2 Sidebar Grouping (UI presentation)

| Group | Items |
|-------|--------|
| **Home** | Overview |
| **Catalog** | Products, Categories*, Brands*, UOM* (*nested under Products expand*) |
| **Stock** | Inventory, Warehouses, Stock Transfers, Batch & Serial, Barcode |
| **Buy** | Procurement, Suppliers |
| **Sell** | Sales Orders, Customers, Returns |
| **Money** | Finance |
| **Insights** | Reports, Notifications |
| **Admin** | Users & Teams, Audit Logs, Settings |

Collapsed sidebar shows icons only; expand reveals labels + nested chevrons.

---

## 4. URL Structure Conventions

| Convention | Rule | Example |
|------------|------|---------|
| App prefix | All authenticated routes under `/app` | `/app/products` |
| Resource plural | Collection nouns plural | `/app/suppliers` |
| Nested domain | Domain modules use path segments | `/app/procurement/orders` |
| IDs | Opaque string IDs (`cuid` / `uuid`) | `/app/products/clx…` |
| Create | `/new` suffix, never modal-only for primary create | `/app/transfers/new` |
| Edit | `/edit` under resource | `/app/products/:id/edit` |
| Query filters | Serializable query params | `?warehouseId=&status=&q=` |
| Tabs | Prefer path or `?tab=` for shareable state | `?tab=ledger` |
| Sort / page | `sort`, `dir`, `page`, `pageSize` | `?sort=sku&dir=asc` |

**Redirect aliases (optional)**
- `/app/dashboard` → `/app`
- `/app/po/:id` → `/app/procurement/orders/:id`
- `/app/so/:id` → `/app/sales/orders/:id`

---

## 5. Breadcrumbs

**Pattern:** `Home › Module › Collection › Entity › Action`

| Page | Breadcrumb |
|------|------------|
| Dashboard | Overview |
| Product list | Overview › Products |
| Product detail | Overview › Products › {SKU} {Name} |
| Product edit | Overview › Products › {SKU} › Edit |
| PO detail | Overview › Procurement › Purchase Orders › {PO Number} |
| GRN create from PO | Overview › Procurement › Receipts › New › From {PO Number} |
| Transfer detail | Overview › Stock Transfers › {Transfer Number} |
| Settings tax | Overview › Settings › Tax |

**Rules**
- Last crumb is current page (not a link).
- Entity crumbs use human-readable codes (`SKU`, `PO-2026-001`) when available; fall back to truncated ID.
- Overflow: collapse middle crumbs into `…` on narrow viewports; keep first + last.

---

## 6. Deep Linking

Every list/detail/create/edit route must be bookmarkable and restoreable after refresh (Zustand persist + URL).

**Deep-link capable state (URL-owned)**
- Filters, search query, pagination, sort
- Active tab on detail pages
- Selected warehouse context (optional `warehouseId` query; also in settings default)
- Report parameters (`from`, `to`, `warehouseId`, `valuationMethod`)

**App-owned (store, not URL)**
- Auth session, ephemeral UI (open drawers), toast queue, unsaved form drafts (optional local draft keys)

**Intended destination after login**
1. Capture `redirect` query on `/login?redirect=/app/…`
2. After successful auth (+ 2FA if needed), navigate to `redirect` if same-origin `/app/*`
3. Else default `/app`

**Invalid deep links**
- Unknown ID → not-found panel within shell with “Back to list”
- Forbidden resource → soft redirect to `/access-denied?from=…`

---

## 7. Role-Based Menu Visibility

Roles (demo personas): **Admin**, **Warehouse Manager**, **Procurement Officer**, **Sales Manager**, **Inventory Clerk**, **Finance Analyst**, **Viewer**.

| Nav item | Admin | WH Mgr | Procurement | Sales | Clerk | Finance | Viewer |
|----------|:-----:|:------:|:-----------:|:-----:|:-----:|:-------:|:------:|
| Overview | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Products | ✓ | ✓ | ✓ | ✓ | ✓ | ○ | ○ |
| Inventory | ✓ | ✓ | ○ | ○ | ✓ | ○ | ○ |
| Warehouses | ✓ | ✓ | ○ | — | ○ | — | ○ |
| Stock Transfers | ✓ | ✓ | — | — | ✓ | — | ○ |
| Procurement | ✓ | ○ | ✓ | — | — | ○ | ○ |
| Suppliers | ✓ | ○ | ✓ | — | — | ○ | ○ |
| Sales Orders | ✓ | ○ | — | ✓ | — | ○ | ○ |
| Customers | ✓ | — | — | ✓ | — | ○ | ○ |
| Returns | ✓ | ✓ | ✓ | ✓ | ✓ | ○ | ○ |
| Batch & Serial | ✓ | ✓ | ○ | ○ | ✓ | — | ○ |
| Barcode Ops | ✓ | ✓ | — | — | ✓ | — | — |
| Finance | ✓ | — | ○ | ○ | — | ✓ | ○ |
| Reports | ✓ | ✓ | ✓ | ✓ | ○ | ✓ | ✓ |
| Notifications | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Users & Teams | ✓ | — | — | — | — | — | — |
| Audit Logs | ✓ | ○ | — | — | — | ○ | — |
| Settings | ✓* | ○ | ○ | ○ | ○ | ○ | ○ |

Legend: **✓** full | **○** read / limited | **—** hidden

\* Company/Tax/Demo reset: Admin only. Appearance: all authenticated users.

**Implementation notes**
- Menu visibility derives from permission keys (`products.read`, `procurement.approve`, …), not hard-coded role names in UI.
- Hidden routes still protected by route guards; never rely on menu alone.
- Viewer: read-only actions disabled; export may be allowed for Reports.

---

## 8. Command Palette

**Trigger:** `Ctrl+K` / `Cmd+K` · Topbar search button  
**Library intent:** cmdk-style palette (see design system)

### 8.1 Command Categories

| Category | Examples |
|----------|----------|
| **Navigation** | Go to Overview, Products, Inventory, Transfers, POs, SOs, Settings… |
| **Create** | New Product, New Transfer, New PO, New SO, New Adjustment, New Return |
| **Search jump** | Open product by SKU, PO by number, SO by number, customer by name |
| **Actions** | Scan barcode console, Run stock valuation, Export current report, Reset demo data (Admin) |
| **Theme** | Toggle dark mode, Compact density |
| **Help** | Open keyboard shortcuts, About STOCKFLOW |

### 8.2 Command Catalog (canonical IDs)

| Command ID | Label | Route / Action | Permission |
|------------|-------|----------------|------------|
| `nav.overview` | Go to Overview | `/app` | authenticated |
| `nav.products` | Go to Products | `/app/products` | `products.read` |
| `nav.inventory` | Go to Inventory | `/app/inventory` | `inventory.read` |
| `nav.warehouses` | Go to Warehouses | `/app/warehouses` | `warehouses.read` |
| `nav.transfers` | Go to Transfers | `/app/transfers` | `transfers.read` |
| `nav.procurement` | Go to Purchase Orders | `/app/procurement/orders` | `procurement.read` |
| `nav.sales` | Go to Sales Orders | `/app/sales/orders` | `sales.read` |
| `nav.returns` | Go to Returns | `/app/returns` | `returns.read` |
| `nav.barcode` | Open Barcode Console | `/app/barcode` | `barcode.operate` |
| `nav.reports` | Go to Reports | `/app/reports` | `reports.read` |
| `nav.settings` | Go to Settings | `/app/settings` | `settings.read` |
| `create.product` | Create Product | `/app/products/new` | `products.write` |
| `create.transfer` | Create Transfer | `/app/transfers/new` | `transfers.write` |
| `create.po` | Create Purchase Order | `/app/procurement/orders/new` | `procurement.write` |
| `create.so` | Create Sales Order | `/app/sales/orders/new` | `sales.write` |
| `create.adjustment` | Create Stock Adjustment | `/app/inventory/adjustments/new` | `inventory.adjust` |
| `create.return` | Create Return | `/app/returns/new` | `returns.write` |
| `action.valuation` | Open Valuation | `/app/inventory/valuation` | `inventory.read` |
| `action.demo-reset` | Reset Demo Data | confirm → service | `settings.demo` |
| `theme.toggle` | Toggle Theme | settingsStore | authenticated |

Commands filtered by role permissions and fuzzy match on label + keywords (`sku`, `grn`, `fifo`, `gst`).

---

## 9. Global Search

**Entry points:** Topbar search input · Command palette “Search…” mode · `/` focus shortcut (optional)

### 9.1 Searchable Entities

| Entity | Primary match fields | Secondary | Result subtitle | Deep link |
|--------|----------------------|-----------|-----------------|-----------|
| Product | SKU, name, barcode | brand, category | SKU · Category | `/app/products/:id` |
| Variant | SKU, barcode | attributes | Parent product | `/app/products/:productId?variant=` |
| Warehouse | code, name | city | Code | `/app/warehouses/:id` |
| Location | code, path label | warehouse | Aisle/Rack/… | `/app/locations/:id` |
| Supplier | name, GSTIN, code | phone, email | GSTIN | `/app/suppliers/:id` |
| Customer | name, GSTIN, code | phone, email | City | `/app/customers/:id` |
| Purchase Order | number | supplier name, status | Status · Total INR | `/app/procurement/orders/:id` |
| Sales Order | number | customer name, status | Status · Total INR | `/app/sales/orders/:id` |
| Transfer | number | from/to warehouse | Status | `/app/transfers/:id` |
| Batch | batchNumber | product SKU, expiry | Expiry | `/app/batches/:id` |
| Serial | serialNumber | product SKU, status | Status | `/app/serials/:id` |
| Invoice | number | customer/supplier | Amount · Status | `/app/finance/invoices/:id` |
| GRN | number | PO number | Status | `/app/procurement/receipts/:id` |
| User | name, email | role | Role | `/app/users/:id` |

### 9.2 Search UX Rules

- Debounced client-side index over persisted Zustand entities (no network).
- Group results by entity type; max N per group (e.g. 5) with “See all in Products →”.
- Highlight matched tokens.
- Empty query shows recent items (last opened IDs in `settingsStore` or `uiStore` recent stack).
- Respect RBAC: omit entity types the user cannot read.

---

## 10. Route Guards & Access Matrix (IA-level)

| Guard | Behavior |
|-------|----------|
| `RequireAuth` | Unauthenticated → `/login?redirect=` |
| `RequireGuest` | Authenticated → `/app` |
| `RequireMfa` | `mfaPending` → `/2fa` |
| `RequirePermission` | Fail → `/access-denied` |
| `RequireSessionFresh` | Expired → `/session-expired` |

---

## 11. Notification & Audit Entry Points

- **Notifications:** badge count on topbar → `/app/notifications` or right drawer; deep link `?id=` opens detail.
- **Audit Logs:** Admin/limited roles; filters in query string (`actorId`, `entityType`, `from`, `to`).

---

## 12. IA Acceptance Checklist

- [ ] Public vs `/app` separation is clear and guarded.
- [ ] Every primary entity has list + detail (+ create where writable).
- [ ] Nested procurement/sales paths match sidebar labels.
- [ ] Breadcrumbs resolve human-readable codes.
- [ ] Deep links restore filters via query params.
- [ ] Menu items hide/disable per permissions.
- [ ] Command palette covers nav + create + key actions.
- [ ] Global search covers all entities listed in §9.1.

---

## Related Documents

- [07 — User Flows and Workflows](./07-user-flows-and-workflows.md)
- [08 — Database and Data Model](./08-database-and-data-model.md)
- [09 — Zustand State Management](./09-zustand-state-management.md)
- [10 — UI/UX Design System](./10-ui-ux-design-system.md)
