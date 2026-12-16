# STOCKFLOW ERP — Functional Requirements

| Attribute | Value |
|-----------|-------|
| **Product** | STOCKFLOW ERP |
| **Document** | 03 — Functional Requirements |
| **Version** | 1.0 |
| **Status** | Implementation-ready |
| **Priority legend** | **Must** = demo-critical · **Should** = strong portfolio value |

Each requirement includes: **ID**, **Description**, **Priority**, **Related modules**.

---

## 1. Landing

| ID | Description | Priority | Related modules |
|----|-------------|----------|-----------------|
| FR-LND-01 | The public landing page displays the **STOCKFLOW** brand as a hero-level signal and the tagline **Intelligent Inventory. Seamless Operations.** | Must | Landing, Brand |
| FR-LND-02 | Landing presents a primary CTA to enter the demo login experience. | Must | Landing, Auth |
| FR-LND-03 | Landing communicates frontend-only portfolio positioning (no fake “cloud signup” that implies a real backend). | Should | Landing |
| FR-LND-04 | Landing supports light/dark theme consistent with app tokens (Deep Navy / Electric Blue / Emerald). | Should | Landing, Settings/Theme |
| FR-LND-05 | Landing highlights module breadth (inventory, warehouse, procurement, sales, finance, audit) without overcrowding the first viewport. | Should | Landing |

---

## 2. Authentication & 2FA

| ID | Description | Priority | Related modules |
|----|-------------|----------|-----------------|
| FR-AUTH-01 | Users authenticate with email + password against seeded demo accounts. | Must | Auth, Users |
| FR-AUTH-02 | All demo roles accept password `Demo@123`. | Must | Auth |
| FR-AUTH-03 | After password success, a 2FA/OTP step is required before entering the app shell. | Must | Auth |
| FR-AUTH-04 | OTP `123456` is accepted; other codes are rejected with an inline error. | Must | Auth |
| FR-AUTH-05 | Login UI offers quick-select cards/list for the nine demo roles (emails prefill). | Should | Auth |
| FR-AUTH-06 | Successful auth creates a persisted session (role, display name, email). | Must | Auth |
| FR-AUTH-07 | Logout clears session and returns to login/landing appropriately. | Must | Auth |
| FR-AUTH-08 | Unauthenticated users cannot access protected routes; they are redirected to login. | Must | Auth, RBAC |
| FR-AUTH-09 | Auth screens show validation for empty email/password and invalid credentials without revealing real security mechanisms beyond demo messaging. | Must | Auth |

---

## 3. RBAC

| ID | Description | Priority | Related modules |
|----|-------------|----------|-----------------|
| FR-RBAC-01 | The system recognizes nine roles: Super Admin, Warehouse Manager, Inventory Manager, Procurement Manager, Sales Manager, Finance Manager, Operations Manager, Auditor, Warehouse Staff. | Must | Users, All |
| FR-RBAC-02 | Sidebar navigation items are filtered by the active role’s View permissions. | Must | Shell, All |
| FR-RBAC-03 | Route guards block navigation to modules without View permission. | Must | Shell, All |
| FR-RBAC-04 | Mutating controls (Create/Edit/Delete/Approve/Export/Manage Settings) are hidden or disabled per verb matrix. | Must | All |
| FR-RBAC-05 | Auditor is read-only across operational modules and may Export audit/report views as defined in the matrix. | Must | Audit, Reports |
| FR-RBAC-06 | Warehouse Staff has restricted operational permissions only (no Users/Settings manage). | Must | Transfers, Inventory, Sales ops |
| FR-RBAC-07 | Super Admin has all verbs on all modules. | Must | All |
| FR-RBAC-08 | Approval actions (PO/SO/Transfer) require Approve permission for that module. | Must | Procurement, Sales, Transfers |

---

## 4. Executive Dashboard

| ID | Description | Priority | Related modules |
|----|-------------|----------|-----------------|
| FR-DASH-01 | Dashboard shows KPI cards (e.g., total SKUs, on-hand value INR, open POs, open SOs, pending transfers, low-stock count). | Must | Dashboard, Inventory, Finance |
| FR-DASH-02 | Dashboard includes at least one trend/breakdown chart (e.g., stock movement or order volume). | Must | Dashboard, Reports |
| FR-DASH-03 | Dashboard surfaces attention widgets: low stock, pending approvals, discrepancies. | Must | Dashboard, Notifications |
| FR-DASH-04 | KPI numbers use INR formatting where monetary. | Must | Dashboard, Finance |
| FR-DASH-05 | Dashboard content respects role visibility (e.g., Sales Manager emphasis on SO KPIs). | Should | Dashboard, RBAC |
| FR-DASH-06 | Empty/zero states show helpful guidance when seed cleared unexpectedly. | Should | Dashboard |

---

## 5. Products & SKU

| ID | Description | Priority | Related modules |
|----|-------------|----------|-----------------|
| FR-PRD-01 | Users with permission can create, view, edit, and delete products/SKUs. | Must | Product & SKU |
| FR-PRD-02 | Product fields include: SKU code, name, description, category, UoM, reorder level, reorder qty, unit cost, unit price, tax/GST %, HSN/SAC-style code, barcode value, track batch (Y/N), track serial (Y/N), status (Active/Inactive). | Must | Product & SKU |
| FR-PRD-03 | SKU codes are unique; create/edit validates uniqueness. | Must | Product & SKU |
| FR-PRD-04 | List supports search, filter (category/status), sort, and pagination. | Must | Product & SKU |
| FR-PRD-05 | Bulk activate/deactivate (or similar) is available to permitted roles. | Should | Product & SKU |
| FR-PRD-06 | Product detail shows linked inventory summary by warehouse. | Should | Product, Inventory |
| FR-PRD-07 | Deleting a product used on open PO/SO/Transfer is blocked or warned. | Must | Product, Procurement, Sales, Transfers |

---

## 6. Inventory

| ID | Description | Priority | Related modules |
|----|-------------|----------|-----------------|
| FR-INV-01 | Inventory list shows on-hand, reserved, available per SKU per warehouse/location as modeled. | Must | Inventory, Warehouse |
| FR-INV-02 | Permitted users can post adjustments (increase/decrease) with reason code and notes. | Must | Inventory, Audit |
| FR-INV-03 | Adjustments update available quantities and write audit + notification events where configured. | Must | Inventory, Audit, Notifications |
| FR-INV-04 | Low-stock is computed from reorder level; flagged in list and alerts. | Must | Inventory, Notifications |
| FR-INV-05 | Inventory supports search/filter by warehouse, SKU, low-stock, sort, pagination. | Must | Inventory |
| FR-INV-06 | Negative on-hand is prevented unless an explicit admin override setting exists (default: prevent). | Must | Inventory, Settings |
| FR-INV-07 | Inventory detail shows recent movements (adjustments, receipts, issues, transfers). | Should | Inventory |

---

## 7. Warehouses

| ID | Description | Priority | Related modules |
|----|-------------|----------|-----------------|
| FR-WH-01 | Users can CRUD warehouses with fields: code, name, type, address, city, state, pincode, GSTIN (optional), status, isDefault. | Must | Warehouse |
| FR-WH-02 | Warehouse supports zones/bins (or locations) as child records for putaway/pick context. | Must | Warehouse |
| FR-WH-03 | Exactly one default warehouse can be marked default (or demo enforces a primary). | Should | Warehouse |
| FR-WH-04 | Warehouse list supports search/filter/sort/pagination. | Must | Warehouse |
| FR-WH-05 | Cannot delete warehouse with non-zero stock without transfer/clearance warning. | Must | Warehouse, Inventory |
| FR-WH-06 | Transfers and inventory references validate warehouse IDs. | Must | Warehouse, Transfers, Inventory |

---

## 8. Stock Transfers

| ID | Description | Priority | Related modules |
|----|-------------|----------|-----------------|
| FR-TR-01 | Users can create stock transfer requests between warehouses with line items (SKU, qty, batch/serial if required). | Must | Stock Transfer, Inventory |
| FR-TR-02 | Transfer status workflow: **Requested → Approved → Dispatched → In Transit → Partially Received → Received**; also **Discrepancy** and **Cancelled**. | Must | Stock Transfer |
| FR-TR-03 | Only roles with Approve may approve/reject from Requested. | Must | Stock Transfer, RBAC |
| FR-TR-04 | Dispatch/in-transit/receive actions update inventory at source/destination per rules. | Must | Stock Transfer, Inventory |
| FR-TR-05 | Partial receive allowed; status becomes Partially Received until complete or discrepancy. | Must | Stock Transfer |
| FR-TR-06 | Quantity mismatch can mark Discrepancy with notes. | Must | Stock Transfer |
| FR-TR-07 | Cancel is confirmation-gated and blocked after terminal Received (policy: no cancel post-Received). | Must | Stock Transfer |
| FR-TR-08 | Transfer list: search/filter by status/warehouse, sort, pagination. | Must | Stock Transfer |
| FR-TR-09 | Status changes emit notifications to relevant roles and audit entries. | Must | Notifications, Audit |

---

## 9. Procurement & Purchase

| ID | Description | Priority | Related modules |
|----|-------------|----------|-----------------|
| FR-PO-01 | Users can CRUD purchase orders with supplier, warehouse, lines (SKU, qty, rate), GST fields, expected date, notes. | Must | Procurement, Supplier |
| FR-PO-02 | PO status workflow: **Draft → Submitted → Approved → Ordered → Partially Received → Received → Closed**; plus **reject** and **cancel** paths. | Must | Procurement |
| FR-PO-03 | Line totals and document totals compute taxable value + GST in INR. | Must | Procurement, Finance |
| FR-PO-04 | Receiving against PO increases inventory and supports partial quantities. | Must | Procurement, Inventory |
| FR-PO-05 | Approval requires Approve permission; reject returns to a rejected/draft-equivalent with reason. | Must | Procurement, RBAC |
| FR-PO-06 | Closed POs are immutable except via controlled reopen if explicitly allowed (default: immutable). | Should | Procurement |
| FR-PO-07 | PO list supports search/filter by status/supplier, sort, pagination, export for permitted roles. | Must | Procurement, Reports |
| FR-PO-08 | Confirmations required for cancel/reject. | Must | Procurement |

---

## 10. Suppliers

| ID | Description | Priority | Related modules |
|----|-------------|----------|-----------------|
| FR-SUP-01 | Users can CRUD suppliers: name, code, contact, email, phone, address, GSTIN, payment terms, status, rating (optional). | Must | Supplier |
| FR-SUP-02 | Supplier codes unique; GSTIN format lightly validated (pattern check). | Must | Supplier |
| FR-SUP-03 | Supplier detail shows related PO history summary. | Should | Supplier, Procurement |
| FR-SUP-04 | List search/filter/sort/pagination; bulk status update Should. | Must / Should | Supplier |
| FR-SUP-05 | Block delete when open POs reference supplier (warn/block). | Must | Supplier, Procurement |

---

## 11. Sales & Orders

| ID | Description | Priority | Related modules |
|----|-------------|----------|-----------------|
| FR-SO-01 | Users can CRUD sales orders with customer, warehouse/fulfillment location, lines, GST, promised date, notes. | Must | Sales, Customer |
| FR-SO-02 | SO status workflow: **Draft → Confirmed → Reserved → Picking → Packed → Shipped → Delivered → Closed**; plus **cancel** and linkage to **returns**. | Must | Sales, Returns |
| FR-SO-03 | Confirm/reserve checks available stock; insufficient stock blocks or warns per settings. | Must | Sales, Inventory |
| FR-SO-04 | Reservation decrements available / increments reserved; ship/deliver issues stock. | Must | Sales, Inventory |
| FR-SO-05 | Totals include GST in INR; Finance views can read amounts. | Must | Sales, Finance |
| FR-SO-06 | Cancel confirmation-gated; restricted after Shipped/Delivered per rules (prefer returns after Delivered). | Must | Sales, Returns |
| FR-SO-07 | List search/filter by status/customer, sort, pagination, export. | Must | Sales |
| FR-SO-08 | Staff may update operational statuses (Picking/Packed) without full SO Create rights if matrix allows Edit on operational fields. | Should | Sales, RBAC |

---

## 12. Customers

| ID | Description | Priority | Related modules |
|----|-------------|----------|-----------------|
| FR-CUS-01 | Users can CRUD customers: name, code, contact, email, phone, billing/shipping address, GSTIN, credit limit (optional), status. | Must | Customer |
| FR-CUS-02 | Unique customer code; GSTIN pattern validation. | Must | Customer |
| FR-CUS-03 | Customer detail shows SO history summary. | Should | Customer, Sales |
| FR-CUS-04 | List search/filter/sort/pagination. | Must | Customer |
| FR-CUS-05 | Block delete with open SOs. | Must | Customer, Sales |

---

## 13. Barcode & QR

| ID | Description | Priority | Related modules |
|----|-------------|----------|-----------------|
| FR-BC-01 | Users can generate barcode/QR representations for SKU codes (and optionally location codes). | Must | Barcode & QR, Product |
| FR-BC-02 | Lookup by scanned/typed code navigates or highlights matching product/inventory row. | Must | Barcode, Product, Inventory |
| FR-BC-03 | Print-friendly label preview page/modal exists. | Should | Barcode |
| FR-BC-04 | Camera/file scan simulation is acceptable; manual entry always available. | Must | Barcode |
| FR-BC-05 | Unauthorized roles cannot access barcode tools if View denied. | Must | Barcode, RBAC |

---

## 14. Batch & Serial

| ID | Description | Priority | Related modules |
|----|-------------|----------|-----------------|
| FR-BS-01 | For batch-tracked SKUs, inbound/outbound flows capture batch ID, mfg/expiry dates as modeled. | Must | Batch & Serial, Inventory |
| FR-BS-02 | For serial-tracked SKUs, unique serial numbers are captured and cannot duplicate for active stock. | Must | Batch & Serial |
| FR-BS-03 | Batch/serial register lists support search/filter (SKU, warehouse, expiry window), sort, pagination. | Must | Batch & Serial |
| FR-BS-04 | Expiry-soon batches raise Amber alerts. | Should | Batch & Serial, Notifications |
| FR-BS-05 | Transfers/SO picks for tracked items require selecting batch/serial when qty moves. | Must | Batch & Serial, Transfers, Sales |
| FR-BS-06 | Audit records batch/serial assignment changes. | Should | Audit |

---

## 15. Returns

| ID | Description | Priority | Related modules |
|----|-------------|----------|-----------------|
| FR-RET-01 | Users can create returns against Delivered (or Closed) SOs with reason codes and line qtys. | Must | Returns, Sales |
| FR-RET-02 | Return statuses include at least: Requested → Approved → Received → Closed (+ Rejected/Cancelled). | Must | Returns |
| FR-RET-03 | Receiving a return restocks inventory (and batch/serial as applicable). | Must | Returns, Inventory |
| FR-RET-04 | Return list search/filter/sort/pagination; confirmations on approve/reject. | Must | Returns |
| FR-RET-05 | Finance can view return value impact in summaries. | Should | Returns, Finance |

---

## 16. Finance / Valuation

| ID | Description | Priority | Related modules |
|----|-------------|----------|-----------------|
| FR-FIN-01 | Inventory valuation view shows on-hand value in INR by SKU/warehouse/category. | Must | Finance, Inventory |
| FR-FIN-02 | At least one valuation method display is supported (e.g., weighted average and/or FIFO illustration). | Must | Finance |
| FR-FIN-03 | Purchase and sales GST summaries are available (taxable, CGST/SGST/IGST-style split optional, total tax). | Should | Finance, Procurement, Sales |
| FR-FIN-04 | Finance screens are exportable for roles with Export. | Must | Finance, Reports |
| FR-FIN-05 | No real payment posting or bank reconciliation. | Must (constraint) | Finance |

---

## 17. Reports & Exports

| ID | Description | Priority | Related modules |
|----|-------------|----------|-----------------|
| FR-RPT-01 | Reports hub lists available reports: inventory position, low stock, PO status, SO status, transfers, valuation, supplier/customer summaries, audit extract. | Must | Reports |
| FR-RPT-02 | Each report supports date/status/warehouse filters as relevant. | Must | Reports |
| FR-RPT-03 | Export to CSV (minimum) client-side; JSON optional. | Must | Reports |
| FR-RPT-04 | Print-friendly layout for key reports. | Should | Reports |
| FR-RPT-05 | Export respects RBAC Export verb. | Must | Reports, RBAC |
| FR-RPT-06 | Charts/tables use consistent brand colors. | Should | Reports, Brand |

---

## 18. Notifications

| ID | Description | Priority | Related modules |
|----|-------------|----------|-----------------|
| FR-NTF-01 | In-app notification center lists alerts (low stock, pending approval, transfer discrepancy, expiry soon, receive complete). | Must | Notifications |
| FR-NTF-02 | Unread count badge in shell header. | Must | Notifications, Shell |
| FR-NTF-03 | Mark as read / mark all read. | Must | Notifications |
| FR-NTF-04 | Clicking a notification navigates to the related entity when possible. | Should | Notifications |
| FR-NTF-05 | Toast notifications for immediate user actions (saved, approved, exported). | Must | Notifications, UX |
| FR-NTF-06 | Notifications persist across refresh. | Should | Notifications |

---

## 19. Users & Team

| ID | Description | Priority | Related modules |
|----|-------------|----------|-----------------|
| FR-USR-01 | Super Admin (Manage) can view the nine demo users and their roles. | Must | User & Team |
| FR-USR-02 | Creating additional demo users is optional; editing display name/role of demo users allowed for Super Admin. | Should | User & Team |
| FR-USR-03 | Password for demo users remains `Demo@123` (no real password management). | Must | User & Team, Auth |
| FR-USR-04 | User list search/filter by role/status. | Should | User & Team |
| FR-USR-05 | Non–Super Admin cannot access user management routes. | Must | User & Team, RBAC |

---

## 20. Audit

| ID | Description | Priority | Related modules |
|----|-------------|----------|-----------------|
| FR-AUD-01 | System writes audit entries for create/update/delete and status/approve transitions on core entities. | Must | Audit Logs |
| FR-AUD-02 | Audit fields: timestamp, actor email/role, action, entity type, entity id, summary/diff snippet. | Must | Audit Logs |
| FR-AUD-03 | Audit list filter by date range, actor, entity type, action; sort; pagination. | Must | Audit Logs |
| FR-AUD-04 | Auditor and permitted roles can export audit logs. | Must | Audit Logs, Reports |
| FR-AUD-05 | Audit entries are immutable in the UI (no edit/delete). | Must | Audit Logs |

---

## 21. Settings

| ID | Description | Priority | Related modules |
|----|-------------|----------|-----------------|
| FR-SET-01 | Settings include org profile (name, logo placeholder, address, GSTIN), locale (INR / en-IN), tax defaults, default warehouse, stock policy flags. | Must | Settings |
| FR-SET-02 | Theme preference: light / dark (persist). | Must | Settings, Theme |
| FR-SET-03 | Only roles with Manage Settings can mutate settings. | Must | Settings, RBAC |
| FR-SET-04 | Others with View may read settings summary. | Should | Settings |

---

## 22. Demo Seed & Reset

| ID | Description | Priority | Related modules |
|----|-------------|----------|-----------------|
| FR-SEED-01 | On first load, deterministic seed data populates all modules with Indian-context fixtures. | Must | All |
| FR-SEED-02 | Seed includes samples across PO/SO/Transfer statuses sufficient to demo workflows. | Must | Procurement, Sales, Transfers |
| FR-SEED-03 | “Reset demo data” action (Super Admin / Settings) replaces store state with seed and confirms via dialog. | Must | Settings |
| FR-SEED-04 | Reset preserves only intentional UX prefs if specified (default: reset entities + notifications; theme may persist). | Should | Settings |
| FR-SEED-05 | Seed version documented in settings/about for supportability. | Should | Settings |

---

## 23. Theme

| ID | Description | Priority | Related modules |
|----|-------------|----------|-----------------|
| FR-THM-01 | App implements light and dark themes using design tokens: Deep Navy/Indigo primary, Electric Blue secondary, Emerald accent, Amber warning, Rose danger, slate/off-white backgrounds. | Must | Theme, Shell |
| FR-THM-02 | Theme toggle available from header and/or settings. | Must | Theme |
| FR-THM-03 | Charts, badges, and critical surfaces remain legible in both themes. | Must | Theme, Dashboard, Reports |

---

## 24. Command Palette

| ID | Description | Priority | Related modules |
|----|-------------|----------|-----------------|
| FR-CMD-01 | Command palette opens via Ctrl/Cmd+K. | Must | Shell |
| FR-CMD-02 | Palette lists navigable modules filtered by RBAC View. | Must | Shell, RBAC |
| FR-CMD-03 | Palette supports quick actions (e.g., Create PO) when Create permitted. | Should | Shell, RBAC |
| FR-CMD-04 | Palette closes on Esc and after navigation. | Must | Shell |
| FR-CMD-05 | Keyboard navigation within palette results. | Must | Shell, a11y |

---

## 25. Global Search

| ID | Description | Priority | Related modules |
|----|-------------|----------|-----------------|
| FR-SRC-01 | Global search queries SKUs, POs, SOs, Transfers, Customers, Suppliers (minimum). | Must | Shell |
| FR-SRC-02 | Results grouped by entity type; click navigates to detail. | Must | Shell |
| FR-SRC-03 | Search respects RBAC (no results for entities user cannot View). | Must | Shell, RBAC |
| FR-SRC-04 | Debounced input; empty state and no-result state. | Should | Shell |
| FR-SRC-05 | Search available from header and/or command palette integration. | Must | Shell |

---

## 26. Cross-Cutting UX Requirements

| ID | Description | Priority | Related modules |
|----|-------------|----------|-----------------|
| FR-UX-01 | Destructive actions use confirmation dialogs. | Must | All |
| FR-UX-02 | Forms show inline validation messages. | Must | All |
| FR-UX-03 | Lists provide empty states with CTA when Create allowed. | Must | All |
| FR-UX-04 | Permission-denied attempts show toast or dedicated message (no blank crash). | Must | RBAC |
| FR-UX-05 | Page titles and breadcrumbs reflect module hierarchy. | Should | Shell |

---

## 27. Requirement Traceability (Epic ↔ FR groups)

| Epic | Primary FR prefixes |
|------|---------------------|
| E-01 Landing | FR-LND |
| E-02 Auth/2FA | FR-AUTH |
| E-03 RBAC | FR-RBAC |
| E-04 Dashboard | FR-DASH |
| E-05 Products | FR-PRD |
| E-06 Inventory | FR-INV |
| E-07 Warehouse | FR-WH |
| E-08 Transfers | FR-TR |
| E-09 Procurement | FR-PO |
| E-10 Suppliers | FR-SUP |
| E-11 Sales | FR-SO |
| E-12 Customers | FR-CUS |
| E-13 Barcode | FR-BC |
| E-14 Batch/Serial | FR-BS |
| E-15 Returns | FR-RET |
| E-16 Finance | FR-FIN |
| E-17 Reports | FR-RPT |
| E-18 Notifications | FR-NTF |
| E-19 Users | FR-USR |
| E-20 Audit | FR-AUD |
| E-21 Settings/Seed/Theme | FR-SET, FR-SEED, FR-THM |
| E-22 Command/Search | FR-CMD, FR-SRC |

---

## 28. Document Control

| Version | Date | Notes |
|---------|------|-------|
| 1.0 | 2026-03-15 | Initial numbered FR catalog |
