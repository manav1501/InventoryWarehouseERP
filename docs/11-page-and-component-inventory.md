# 11 — Page and Component Inventory

| Attribute | Value |
|-----------|-------|
| **Product** | STOCKFLOW ERP |
| **Tagline** | Intelligent Inventory. Seamless Operations. |
| **Document** | 11 — Page and Component Inventory |
| **Version** | 1.0 |
| **Status** | Implementation-ready |
| **Scope** | Frontend-only · every route + reusable component · page → components → stores |

Cross-references: [06 IA](./06-information-architecture.md) · [04 Modules](./04-modules-and-feature-breakdown.md) · [09 Stores](./09-zustand-state-management.md) · [05 RBAC](./05-user-roles-and-permissions.md) · [10 Design](./10-ui-ux-design-system.md)

---

## 1. Conventions

| Term | Meaning |
|------|---------|
| **Page** | Route-level screen under `src/pages/**` |
| **Feature component** | Module-specific UI under `src/features/<module>/**` |
| **Shared component** | Reusable under `src/components/**` |
| **Drawer variant** | Side panel for quick view/edit without leaving list |
| **Shell** | Authenticated layout wrapping all `/app/*` routes |
| **Stores** | Zustand stores read/written via services (see doc 09) |

**Variant legend:** L = List · D = Detail · C = Create · E = Edit · Dr = Drawer · Tab = Nested tab panel

---

## 2. Public Pages (Unauthenticated)

| Page | Path | File (suggested) | Key components | Stores |
|------|------|------------------|----------------|--------|
| Landing | `/` | `pages/public/LandingPage.tsx` | `LandingHero`, `LandingNav`, `LandingFeatures`, `LandingModulesMap`, `LandingDemoHonesty`, `LandingFooter`, `ThemeSwitcher` | `settingsStore` (theme only) |
| Login | `/login` | `pages/public/LoginPage.tsx` | `AuthLayout`, `LoginForm`, `DemoRoleQuickLinks`, `PasswordField` | `authStore`, `userStore` (read demo users) |
| Demo account selector | `/demo` | `pages/public/DemoSelectPage.tsx` | `AuthLayout`, `DemoRoleCard`, `DemoRoleGrid` | `authStore`, `userStore` |
| Forgot password | `/forgot-password` | `pages/public/ForgotPasswordPage.tsx` | `AuthLayout`, `ForgotPasswordForm` | `authStore` (simulated token flag only) |
| Reset password | `/reset-password` | `pages/public/ResetPasswordPage.tsx` | `AuthLayout`, `ResetPasswordForm` | `authStore` (token check simulation) |
| 2FA OTP | `/2fa` | `pages/public/TwoFactorPage.tsx` | `AuthLayout`, `OtpInput`, `ResendOtpButton`, `DemoOtpHint` | `authStore` |
| Profile setup | `/profile-setup` | `pages/public/ProfileSetupPage.tsx` | `AuthLayout`, `ProfileSetupForm` | `authStore`, `userStore`, `settingsStore` |
| Session expired | `/session-expired` | `pages/public/SessionExpiredPage.tsx` | `AuthLayout`, `SessionExpiredPanel` | `authStore` |
| Access denied | `/access-denied` | `pages/public/AccessDeniedPage.tsx` | `AuthLayout` or `AppShell` (if partial session), `AccessDeniedPanel` | `authStore`, `userStore` |

### Landing quality bar (CareSuite-style portfolio)

| Requirement | Detail |
|-------------|--------|
| Brand first | **STOCKFLOW** is hero-level; tagline secondary |
| Dual CTAs | **Explore Live Demo** → `/demo` · **Explore Features** → `#features` |
| Honest MFA | Copy states demo OTP `123456`; no implication of real SMS/email |
| Feature → pages | Each feature section links or maps to a real `/app/*` capability |
| Testimonials | Illustrative only — label **“Illustrative feedback”**; never “Verified” |
| Theme | Light/dark via tokens from doc 10; no purple-cliché defaults |

### Public page → component → store map (detail)

```
LandingPage
  → LandingNav, LandingHero, LandingFeatures, LandingModulesMap,
    LandingDemoHonesty, LandingFooter, ThemeSwitcher
  → settingsStore.theme

LoginPage
  → AuthLayout, LoginForm, DemoRoleQuickLinks
  → authStore (login), userStore (persona emails)

DemoSelectPage
  → AuthLayout, DemoRoleGrid / DemoRoleCard
  → authStore.demoLogin, userStore

ForgotPasswordPage / ResetPasswordPage
  → AuthLayout, forms
  → authStore (simulated resetTokenAccepted flag; never persist plaintext password)

TwoFactorPage
  → AuthLayout, OtpInput, ResendOtpButton, DemoOtpHint
  → authStore.verifyMfa / resend simulation

ProfileSetupPage
  → ProfileSetupForm (display name, avatar initials, preferred warehouse)
  → userStore, settingsStore, authStore

SessionExpiredPage / AccessDeniedPage
  → panels + CTA to /login or /app
  → authStore
```

---

## 3. App Shell (all authenticated routes)

| Component | Path (suggested) | Role | Stores |
|-----------|------------------|------|--------|
| `AppShell` | `components/layout/AppShell.tsx` | Sidebar + Topbar + Outlet + drawers | `uiStore`, `authStore`, `settingsStore` |
| `Sidebar` | `components/layout/Sidebar.tsx` | Nav tree, collapse, role filter | `authStore`, `userStore`, `uiStore` |
| `Topbar` | `components/layout/Topbar.tsx` | Search, command, warehouse, theme, bell, profile | multiple (see below) |
| `Breadcrumbs` | `components/layout/Breadcrumbs.tsx` | IA crumbs | route + entity selectors |
| `CommandPalette` | `components/command/CommandPalette.tsx` | ⌘K navigation & actions | `uiStore` + permission-gated commands |
| `GlobalSearch` | `components/search/GlobalSearch.tsx` | Cross-entity search | `searchService` → all domain stores |
| `ThemeSwitcher` | `components/theme/ThemeSwitcher.tsx` | Light / dark / system | `settingsStore` |
| `WarehouseSelector` | `components/warehouse/WarehouseSelector.tsx` | Active warehouse context | `settingsStore`, `warehouseStore` |
| `NotificationBell` | `components/notifications/NotificationBell.tsx` | Unread badge + popover | `notificationStore` |
| `ProfileDropdown` | `components/user/ProfileDropdown.tsx` | Profile, settings, logout | `authStore`, `userStore` |
| `PermissionGate` | `components/auth/PermissionGate.tsx` | Hide/disable by verb | `userStore` + session role |
| `ErrorBoundary` | `components/system/ErrorBoundary.tsx` | Route/feature crash boundary | none |
| `RouteGuard` | `components/auth/RouteGuard.tsx` | Auth + permission + MFA gate | `authStore`, `userStore` |

**Shell store usage**

| Shell piece | Reads | Writes |
|-------------|-------|--------|
| Sidebar | `userStore` permissions, `uiStore.sidebarCollapsed` | `uiStore` |
| Topbar | notifications unread, warehouse list, theme | `settingsStore`, `uiStore` |
| CommandPalette | permissions | `uiStore.commandPaletteOpen` |
| GlobalSearch | products, POs, SOs, customers, suppliers, warehouses, transfers | `settingsStore.recentIds` |
| NotificationBell | `notificationStore` | markRead |
| ProfileDropdown | current user | `authStore.clearSession` via logout |

---

## 4. Shared Enterprise Components

### 4.1 Data display

| Component | Purpose | Typical props |
|-----------|---------|---------------|
| `DataTable` | Enterprise TanStack Table wrapper | columns, data, sorting, filtering, pagination, row selection, density, column visibility, export hooks |
| `DataTableToolbar` | Search, filters, bulk actions, view options | — |
| `DataTablePagination` | Page size + page controls | — |
| `DataTableColumnHeader` | Sortable header + pin/hide menu | — |
| `KPICard` / `KPIStatGrid` | Dashboard & report KPIs | label, value, unit, delta, href, sparkline |
| `ChartCard` | Recharts container with title/export | chart type, series, empty state |
| `StatusBadge` | PO/SO/Transfer/stock status chips | status enum → token color |
| `MoneyText` | INR `en-IN` formatting | amount, compact? |
| `QtyText` | Quantity + UoM | qty, uom |
| `EntityLink` | Deep link to detail | type, id, label |
| `CopyableCode` | SKU / PO number copy | value |
| `RelativeTime` | date-fns relative + absolute tooltip | iso |

### 4.2 Overlays & feedback

| Component | Purpose |
|-----------|---------|
| `ConfirmDialog` | Destructive / financial confirmations |
| `FormDialog` | Small create/edit dialogs (secondary entities) |
| `DetailDrawer` | Quick preview from list rows |
| `FormDrawer` | Create/edit in drawer where IA allows |
| `EmptyState` | No rows / no seed / filtered empty |
| `ErrorState` | Soft failure with retry |
| `Skeleton` / `TableSkeleton` / `PageSkeleton` | Loading hydration |
| `PageHeader` | Title, description, primary/secondary actions |
| `FilterBar` | Composed filters for lists/reports |
| `ExportMenu` | CSV / XLSX / PDF / Print |
| `Sonner` toasts | Success/error/info (via sonner) |

### 4.3 Forms

| Component | Purpose |
|-----------|---------|
| `Form` | RHF + Zod resolver wrapper |
| `FormField` | Label + control + error |
| `FormSection` | Grouped fields |
| `SkuField`, `GstinField`, `PhoneField`, `EmailField`, `InrField`, `QtyField` | Domain inputs with masks/validators |
| `DatePickerField`, `DateRangeField` | date-fns + calendar |
| `WarehouseSelect`, `LocationSelect`, `ProductCombobox`, `SupplierCombobox`, `CustomerCombobox` | Entity pickers |
| `LineItemsEditor` | PO/SO/Transfer/GRN lines grid |
| `AddressFields` | Indian address (state code, PIN) |

### 4.4 Auth / RBAC helpers

| Component | Purpose |
|-----------|---------|
| `PermissionGate` | `module` + `verb`; `fallback="hide" \| "disable"` |
| `Can` | Shorthand alias of PermissionGate |
| `RequireAuth` | Redirect unauthenticated |
| `RequireMfa` | Force `/2fa` when `mfaPending` |

### 4.5 Misc shared

| Component | Purpose |
|-----------|---------|
| `QrCodeDisplay` | `react-qr-code` wrapper |
| `BarcodePreview` | Simulated barcode visual |
| `PdfExportButton` | jsPDF trigger |
| `XlsxExportButton` | SheetJS trigger |
| `PrintButton` | `window.print` + print CSS |
| `MotionPage` | Framer Motion page enter |
| `SoftLockBanner` | Entity locked by another demo “user” / status |

---

## 5. App Pages by Module (18)

Base path: `/app`. Each row lists variants and primary mapping.

### Module 1 — Executive Dashboard

| Page | Path | Variants | Feature components | Stores |
|------|------|----------|-------------------|--------|
| Dashboard | `/app` (alias `/app/dashboard`) | L (widgets) | `DashboardKpiGrid`, `StockValueChart`, `OrderVolumeChart`, `AttentionList`, `PendingApprovalsWidget`, `LowStockWidget`, `QuickLinks` | `inventoryStore`, `procurementStore`, `salesStore`, `transferStore`, `returnsStore`, `notificationStore`, `financeStore`, `productStore`, `settingsStore` |

### Module 2 — Products & Catalog

| Page | Path | Variants | Feature components | Stores |
|------|------|----------|-------------------|--------|
| Product list | `/app/products` | L, Dr | `ProductTable`, `ProductFilters`, `ProductQuickDrawer`, `BulkStatusActions` | `productStore`, `inventoryStore` |
| Product create | `/app/products/new` | C | `ProductForm`, `BarcodeSection`, `TaxSection`, `TrackingFlags` | `productStore`, `settingsStore` (sequences) |
| Product detail | `/app/products/:productId` | D, Tab | `ProductHeader`, `InventoryByWarehouseTab`, `BatchesTab`, `SerialsTab`, `AuditSnippet` | `productStore`, `inventoryStore`, `batchStore`, `serialStore`, `auditStore` |
| Product edit | `/app/products/:productId/edit` | E | `ProductForm` | `productStore` |
| Categories | `/app/categories` | L, C/E dialog | `CategoryTable`, `CategoryFormDialog` | `productStore` |
| Brands | `/app/brands` | L, C/E dialog | `BrandTable`, `BrandFormDialog` | `productStore` |
| UOM | `/app/uom` | L, C/E dialog | `UomTable`, `UomFormDialog` | `productStore` |

### Module 3 — Inventory

| Page | Path | Variants | Feature components | Stores |
|------|------|----------|-------------------|--------|
| Stock balances | `/app/inventory` | L, Dr | `InventoryTable`, `InventoryFilters`, `BalanceDrawer`, `AvailableHint` | `inventoryStore`, `productStore`, `warehouseStore`, `locationStore` |
| Adjustments list | `/app/inventory/adjustments` | L | `AdjustmentTable` | `inventoryStore` |
| Adjustment create | `/app/inventory/adjustments/new` | C | `AdjustmentForm`, `ConfirmDialog` | `inventoryStore`, `productStore`, `warehouseStore` |
| Adjustment detail | `/app/inventory/adjustments/:adjustmentId` | D | `AdjustmentDetail` | `inventoryStore`, `auditStore` |
| Cycle counts | `/app/inventory/cycle-counts` | L | `CycleCountTable` | `inventoryStore` |
| Cycle count detail | `/app/inventory/cycle-counts/:countId` | D, E | `CycleCountSession`, `VariancePostDialog` | `inventoryStore` |
| Stock ledger | `/app/inventory/ledger` | L | `LedgerTable`, `LedgerFilters` | `inventoryStore` |
| Valuation | `/app/inventory/valuation` | L | `ValuationTable`, `ValuationMethodSelect`, `ExportMenu` | `inventoryStore`, `productStore`, `financeStore`, `settingsStore` |

### Module 4 — Warehouses & Locations

| Page | Path | Variants | Feature components | Stores |
|------|------|----------|-------------------|--------|
| Warehouse list | `/app/warehouses` | L, Dr | `WarehouseTable`, `WarehouseDrawer` | `warehouseStore` |
| Warehouse create | `/app/warehouses/new` | C | `WarehouseForm` | `warehouseStore` |
| Warehouse detail | `/app/warehouses/:warehouseId` | D, Tab | `WarehouseHeader`, `ZonesTab`, `UtilizationChart`, `LocationsTab` | `warehouseStore`, `locationStore`, `inventoryStore` |
| Warehouse zones | `/app/warehouses/:warehouseId/zones` | L, C/E | `ZoneTable`, `ZoneForm` | `warehouseStore` |
| Locations browser | `/app/locations` | L | `LocationTable`, `LocationTree` | `locationStore`, `warehouseStore` |
| Location detail | `/app/locations/:locationId` | D | `LocationDetail`, `StockAtLocation` | `locationStore`, `inventoryStore` |

### Module 5 — Stock Transfers

| Page | Path | Variants | Feature components | Stores |
|------|------|----------|-------------------|--------|
| Transfer list | `/app/transfers` | L, Dr | `TransferTable`, `TransferFilters`, `TransferQuickDrawer` | `transferStore`, `warehouseStore` |
| Transfer create | `/app/transfers/new` | C | `TransferForm`, `LineItemsEditor`, `AvailabilityChecker` | `transferStore`, `inventoryStore`, `warehouseStore`, `productStore` |
| Transfer detail | `/app/transfers/:transferId` | D | `TransferStatusStepper`, `TransferLines`, `DispatchReceiveActions`, `ConfirmDialog` | `transferStore`, `inventoryStore`, `serialStore`, `batchStore`, `notificationStore`, `auditStore` |

### Module 6 — Procurement

| Page | Path | Variants | Feature components | Stores |
|------|------|----------|-------------------|--------|
| Requisitions list | `/app/procurement/requisitions` | L | `RequisitionTable` | `procurementStore` |
| Requisition create | `/app/procurement/requisitions/new` | C | `RequisitionForm` | `procurementStore`, `productStore` |
| Requisition detail | `/app/procurement/requisitions/:prId` | D | `RequisitionDetail`, `ConvertToPoAction` | `procurementStore` |
| PO list | `/app/procurement/orders` | L, Dr | `PurchaseOrderTable`, `PoQuickDrawer` | `procurementStore`, `supplierStore` |
| PO create | `/app/procurement/orders/new` | C | `PurchaseOrderForm`, `LineItemsEditor`, `GstLineSummary` | `procurementStore`, `supplierStore`, `productStore`, `settingsStore` |
| PO detail | `/app/procurement/orders/:poId` | D | `PoStatusStepper`, `PoLines`, `ApproveRejectActions`, `ReceiveShortcut` | `procurementStore`, `auditStore`, `notificationStore` |
| GRN list | `/app/procurement/receipts` | L | `GrnTable` | `procurementStore` |
| GRN create | `/app/procurement/receipts/new` | C | `GrnForm`, `BatchSerialCapture`, `ConfirmDialog` | `procurementStore`, `inventoryStore`, `batchStore`, `serialStore` |
| GRN detail | `/app/procurement/receipts/:grnId` | D | `GrnDetail` | `procurementStore`, `inventoryStore`, `auditStore` |
| Supplier invoices | `/app/procurement/invoices` | L, D drawer | `SupplierInvoiceTable` | `procurementStore`, `financeStore` |

### Module 7 — Suppliers

| Page | Path | Variants | Feature components | Stores |
|------|------|----------|-------------------|--------|
| Supplier list | `/app/suppliers` | L, Dr | `SupplierTable`, `SupplierDrawer` | `supplierStore` |
| Supplier create | `/app/suppliers/new` | C | `SupplierForm`, `GstinField`, `AddressFields` | `supplierStore` |
| Supplier detail | `/app/suppliers/:supplierId` | D, Tab | `SupplierHeader`, `RelatedPosTab`, `PerformanceTab` | `supplierStore`, `procurementStore` |

### Module 8 — Sales Orders

| Page | Path | Variants | Feature components | Stores |
|------|------|----------|-------------------|--------|
| SO list | `/app/sales/orders` | L, Dr | `SalesOrderTable`, `SoQuickDrawer` | `salesStore`, `customerStore` |
| SO create | `/app/sales/orders/new` | C | `SalesOrderForm`, `LineItemsEditor`, `CreditLimitBanner`, `AvailabilityChecker` | `salesStore`, `customerStore`, `inventoryStore`, `productStore` |
| SO detail | `/app/sales/orders/:soId` | D | `SoStatusStepper`, `ReserveShipActions`, `SoLines`, `ConfirmDialog` | `salesStore`, `inventoryStore`, `serialStore`, `batchStore`, `financeStore`, `auditStore` |
| Shipments list | `/app/sales/shipments` | L | `ShipmentTable` | `salesStore` |
| Shipment detail | `/app/sales/shipments/:shipmentId` | D | `ShipmentDetail`, `MarkDeliveredAction` | `salesStore` |

### Module 9 — Customers

| Page | Path | Variants | Feature components | Stores |
|------|------|----------|-------------------|--------|
| Customer list | `/app/customers` | L, Dr | `CustomerTable`, `CustomerDrawer` | `customerStore` |
| Customer create | `/app/customers/new` | C | `CustomerForm`, `GstinField`, `CreditLimitField` | `customerStore` |
| Customer detail | `/app/customers/:customerId` | D, Tab | `CustomerHeader`, `OrdersTab`, `AgingTab` | `customerStore`, `salesStore`, `financeStore` |

### Module 10 — Returns

| Page | Path | Variants | Feature components | Stores |
|------|------|----------|-------------------|--------|
| Returns list | `/app/returns` | L, Dr | `ReturnTable`, `ReturnFilters` | `returnsStore` |
| Return create | `/app/returns/new` | C | `ReturnForm`, `DispositionPicker` | `returnsStore`, `salesStore`, `procurementStore`, `inventoryStore` |
| Return detail | `/app/returns/:returnId` | D | `ReturnDetail`, `ProcessDispositionActions`, `ConfirmDialog` | `returnsStore`, `inventoryStore`, `financeStore`, `auditStore` |

### Module 11 — Batch & Serial

| Page | Path | Variants | Feature components | Stores |
|------|------|----------|-------------------|--------|
| Batches list | `/app/batches` | L, Dr | `BatchTable`, `ExpiryFilters` | `batchStore`, `productStore` |
| Batch detail | `/app/batches/:batchId` | D | `BatchDetail`, `RecallAction` | `batchStore`, `inventoryStore` |
| Serials list | `/app/serials` | L, Dr | `SerialTable`, `SerialStatusFilter` | `serialStore`, `productStore` |
| Serial detail | `/app/serials/:serialId` | D | `SerialDetail`, `SerialHistoryTimeline` | `serialStore`, `auditStore` |

### Module 12 — Barcode Operations

| Page | Path | Variants | Feature components | Stores |
|------|------|----------|-------------------|--------|
| Scan console | `/app/barcode` | ops | `ScanConsole`, `ManualBarcodeInput`, `ScanResultPanel` | `productStore`, `inventoryStore`, `serialStore` |
| Label queue | `/app/barcode/labels` | L | `LabelQueue`, `QrCodeDisplay`, `PdfExportButton` | `productStore`, `settingsStore` |
| Scan history | `/app/barcode/history` | L | `ScanHistoryTable` | local/ephemeral or `auditStore` events |

### Module 13 — Finance

| Page | Path | Variants | Feature components | Stores |
|------|------|----------|-------------------|--------|
| Finance overview | `/app/finance` | L | `FinanceKpiGrid`, `ReceivablesPayablesCharts` | `financeStore`, `salesStore`, `procurementStore` |
| Sales invoices | `/app/finance/invoices` | L | `InvoiceTable` | `financeStore` |
| Invoice detail | `/app/finance/invoices/:invoiceId` | D | `InvoiceDetail`, `GstBreakdown` | `financeStore`, `salesStore` |
| Payments | `/app/finance/payments` | L | `PaymentTable` | `financeStore` |
| Tax / GST view | `/app/finance/tax` | D | `TaxConfigView` | `financeStore`, `settingsStore` |
| Aging | `/app/finance/aging` | L | `AgingTable`, `AgingChart` | `financeStore` |

### Module 14 — Reports & Analytics

| Page | Path | Variants | Feature components | Stores |
|------|------|----------|-------------------|--------|
| Report catalog | `/app/reports` | L | `ReportCatalog`, `ReportCard` | `userStore` (permissions) |
| Report runner | `/app/reports/:reportKey` | runner | `ReportFilters`, `ReportDataTable`, `ReportCharts`, `ExportMenu` | via `reportService` → domain stores |
| Export history | `/app/reports/exports` | L | `ExportHistoryTable` | `settingsStore` / local export log |

See [13 — Reporting and Analytics](./13-reporting-and-analytics.md) for full report definitions.

### Module 15 — Notifications

| Page | Path | Variants | Feature components | Stores |
|------|------|----------|-------------------|--------|
| Notifications | `/app/notifications` | L | `NotificationList`, `MarkAllRead`, `NotificationFilters` | `notificationStore` |

### Module 16 — Users & Teams

| Page | Path | Variants | Feature components | Stores |
|------|------|----------|-------------------|--------|
| Users list | `/app/users` | L, Dr | `UserTable`, `UserDrawer` | `userStore` |
| User detail | `/app/users/:userId` | D, E | `UserDetail`, `UserRoleSelect` | `userStore`, `auditStore` |
| Roles list | `/app/roles` | L | `RoleTable`, `PermissionMatrixView` | `userStore` |
| Role detail | `/app/roles/:roleId` | D | `RolePermissionMatrix` | `userStore` |

### Module 17 — Audit Logs

| Page | Path | Variants | Feature components | Stores |
|------|------|----------|-------------------|--------|
| Audit | `/app/audit` | L | `AuditTable`, `AuditFilters`, `AuditDetailDrawer`, `ExportMenu` | `auditStore` |

### Module 18 — Settings

| Page | Path | Variants | Feature components | Stores |
|------|------|----------|-------------------|--------|
| Settings hub | `/app/settings` | hub | `SettingsNavCards` | `settingsStore` |
| Company | `/app/settings/company` | E | `CompanyProfileForm` | `settingsStore` |
| Tax | `/app/settings/tax` | E | `TaxSettingsForm` | `settingsStore`, `financeStore` |
| Inventory rules | `/app/settings/inventory` | E | `InventoryRulesForm` | `settingsStore` |
| Notification prefs | `/app/settings/notifications` | E | `NotificationPrefsForm` | `settingsStore` |
| Security (demo) | `/app/settings/security` | E | `SecurityDemoForm`, `MfaToggleDemo` | `userStore`, `authStore` |
| Demo reset | `/app/settings/demo` | ops | `DemoResetPanel`, `ConfirmDialog` | **all** via `demoService` |
| Appearance | `/app/settings/appearance` | E | `AppearanceForm`, `ThemeSwitcher`, `DensitySelect` | `settingsStore`, `uiStore` |

---

## 6. Master Page → Components → Stores Matrix (condensed)

| Route family | Always includes | Core stores |
|--------------|-----------------|-------------|
| Public auth | `AuthLayout`, forms | `authStore`, `userStore` |
| `/app` shell | `AppShell`, `Sidebar`, `Topbar`, `Breadcrumbs`, `PermissionGate` | `authStore`, `uiStore`, `settingsStore`, `notificationStore` |
| Catalog | `DataTable`, `ProductForm` / category dialogs | `productStore` |
| Stock | `DataTable`, balance/ledger/valuation | `inventoryStore`, `warehouseStore`, `locationStore` |
| Transfers | stepper + lines + confirm | `transferStore`, `inventoryStore` |
| Buy | PO/GRN forms + GST summary | `procurementStore`, `supplierStore` |
| Sell | SO/ship forms + credit/availability | `salesStore`, `customerStore`, `inventoryStore` |
| Returns | disposition UI | `returnsStore`, `inventoryStore` |
| Traceability | batch/serial tables | `batchStore`, `serialStore` |
| Barcode | scan console + QR | `productStore` |
| Finance | KPI + aging + invoices | `financeStore` |
| Reports | catalog + runner + export | multi-store via `reportService` |
| Admin | users/roles/audit/settings | `userStore`, `auditStore`, `settingsStore` |

---

## 7. Suggested Source Tree (components & pages)

```
src/
  pages/
    public/          # Landing, Login, Demo, Forgot, Reset, 2FA, ProfileSetup, SessionExpired, AccessDenied
    app/
      dashboard/
      products/
      inventory/
      warehouses/
      transfers/
      procurement/
      suppliers/
      sales/
      customers/
      returns/
      batches/
      serials/
      barcode/
      finance/
      reports/
      notifications/
      users/
      audit/
      settings/
  components/
    layout/          # AppShell, Sidebar, Topbar, Breadcrumbs
    auth/            # PermissionGate, RouteGuard, AuthLayout
    table/           # DataTable*
    kpi/
    charts/
    dialogs/
    drawers/
    forms/
    feedback/        # Empty, Error, Skeleton
    command/
    search/
    theme/
    system/          # ErrorBoundary
  features/
    products/
    inventory/
    warehouses/
    transfers/
    procurement/
    sales/
    returns/
    batch-serial/
    barcode/
    finance/
    reports/
    notifications/
    users/
    audit/
    settings/
    landing/
    auth/
```

---

## 8. Implementation Checklist

- [ ] Every route in [06 IA](./06-information-architecture.md) has a page file
- [ ] Every mutating page uses domain **service**, not raw multi-store writes
- [ ] Every list uses `DataTable` + filters + empty/error/skeleton
- [ ] Every create/edit uses RHF + Zod schemas from doc 14
- [ ] `PermissionGate` wraps Create/Edit/Delete/Approve/Export actions
- [ ] Drawers are additive UX; primary create remains `/new` routes
- [ ] Landing CTAs and feature map point to real working pages
- [ ] Destructive/financial actions use `ConfirmDialog` (doc 14)

---

## 9. Related Documents

| Doc | Topic |
|-----|-------|
| 06 | Routes, breadcrumbs, deep links |
| 04 | Module feature detail |
| 09 | Store catalog |
| 10 | Visual tokens & component density |
| 12 | Auth pages behavior |
| 13 | Report runner pages |
| 14 | Form schemas & confirmation gates |
| 15 | Seed data powering lists |
