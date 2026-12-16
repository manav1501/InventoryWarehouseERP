# STOCKFLOW ERP — Full Phase-Wise Implementation Prompts

**How to use**
1. Open a **new chat** for each phase (recommended for large phases).
2. Paste **PROMPT 0 (Global Rules)** first, then paste **that phase’s prompt**.
3. Wait until the phase exit criteria are met before starting the next phase.
4. Always tell the agent: *Read `DEVELOPMENT_STATUS.md` and relevant `/docs` first.*
5. After each phase, the agent must update `DEVELOPMENT_STATUS.md`.

**Product:** STOCKFLOW ERP — Intelligent Inventory. Seamless Operations.  
**Mode:** Frontend-only · Zustand + persist · INR / GST / Indian business context

---

# PROMPT 0 — GLOBAL RULES (paste with EVERY phase)

```text
GLOBAL RULES FOR STOCKFLOW ERP (apply to this entire phase)

You are a Principal Product Designer, Enterprise ERP Architect, Senior UI/UX Engineer, and Senior Frontend Developer with 20+ years building enterprise SaaS.

PRODUCT
- Name: STOCKFLOW ERP
- Tagline: Intelligent Inventory. Seamless Operations.
- This is a FRONTEND-ONLY portfolio ERP. No backend, API server, DB server, or external auth.

STACK (latest stable compatible)
React, TypeScript, Vite, Tailwind CSS, shadcn/ui, Zustand, Zustand Persist Middleware,
React Router, React Hook Form, Zod, TanStack Table, Recharts, Framer Motion, Lucide React,
Sonner, date-fns, react-qr-code, jsPDF, xlsx

HARD RULES
1. Follow /docs as source of truth (especially 04, 05, 07, 08, 09, 10, 14, 15, 16, 19).
2. Read DEVELOPMENT_STATUS.md before coding. Update it when the phase completes.
3. No dead buttons. No fake success toasts without real Zustand updates.
4. No placeholder pages for core ERP modules. No TODO for core workflows.
5. UI → domain services (lib/services) → Zustand stores. Never mutate unrelated stock from random UI handlers.
6. Never store plaintext passwords in persistent storage. Demo credentials only in config.
7. Demo password for all roles: Demo@123. Demo OTP: 123456.
8. INR, GST, Indian addresses/phones/date formats by default.
9. Available stock formula: available = onHand - reserved - damaged - quarantined.
10. Transfers must NEVER duplicate stock (use in-transit correctly).
11. Light + dark mode, responsive, prefers-reduced-motion, accessible labels/focus.
12. Brand colors: Deep Navy/Indigo primary, Electric Blue secondary, Emerald accent, Amber warning, Rose danger, Slate/off-white background.
13. Reuse Enterprise DataTable for major lists (search, sort, pagination, column visibility, row selection, bulk actions, export, empty/loading/error).
14. Append audit logs for important actions. Emit notifications from real events.
15. After the phase: verify TypeScript/build, key routes, and interactions; update DEVELOPMENT_STATUS.md; summarize what was done and what is next.

SECURITY DISCLOSURE (always honest in UI copy where relevant)
This is a frontend-only portfolio demonstration. Auth, OTP, and permissions are simulated locally — not production-grade security.

DO ONLY THIS PHASE. Do not skip ahead. Do not leave the phase half-done.
```

---

# PHASE A — Repository Analysis

```text
PHASE A — ANALYZE REPOSITORY

Goal: Inspect the workspace and report current state before any coding.

Tasks:
1. List root files and folders.
2. Confirm /docs exists and list documentation files.
3. Check if any app scaffold already exists (package.json, src/, vite.config, etc.).
4. Read DEVELOPMENT_STATUS.md if present.
5. Report: what exists, what is missing, whether we can start Phase C scaffold safely.

Do NOT create application code in this phase.
Update DEVELOPMENT_STATUS.md Phase A = complete.
```

---

# PHASE B — Documentation (already done — keep for from-scratch reruns)

```text
PHASE B — CREATE COMPLETE PROJECT DOCUMENTATION

Before writing application code, create implementation-ready docs in /docs:

01-project-overview.md
02-product-requirements-document.md
03-functional-requirements.md
04-modules-and-feature-breakdown.md
05-user-roles-and-permissions.md
06-information-architecture.md
07-user-flows-and-workflows.md
08-database-and-data-model.md
09-zustand-state-management.md
10-ui-ux-design-system.md
11-page-and-component-inventory.md
12-authentication-and-security.md
13-reporting-and-analytics.md
14-validation-and-business-rules.md
15-demo-data-and-seed-strategy.md
16-technical-architecture.md
17-testing-and-quality-assurance.md
18-development-roadmap.md
19-acceptance-criteria.md
20-future-enhancements.md

Also create:
- docs/00-documentation-index.md
- docs/21-implementation-plan.md
- docs/22-master-implementation-prompt.md
- DEVELOPMENT_STATUS.md

For every module document: Purpose, Features, Screens, Roles, Permissions, Fields, CRUD,
Business rules, Validations, Search/Filter/Sort/Pagination, Bulk actions, Relationships,
Status workflows, Notifications, Analytics, Empty/Error states, Confirmations, Audit,
Dependencies.

Do NOT start app implementation until documentation is complete.
```

---

# PHASE C — Project Scaffold & Dependencies

```text
PHASE C — PROJECT ARCHITECTURE AND DEPENDENCIES

Create the STOCKFLOW ERP Vite + React + TypeScript application foundation.

REQUIREMENTS
1. Scaffold Vite React-TS in the repo root (preserve existing /docs and DEVELOPMENT_STATUS.md).
2. Install and configure:
   - Tailwind CSS
   - shadcn/ui (base setup)
   - Zustand + persist
   - React Router
   - React Hook Form + Zod
   - TanStack Table
   - Recharts
   - Framer Motion
   - Lucide React
   - Sonner
   - date-fns
   - react-qr-code
   - jsPDF
   - xlsx
   - Vitest (+ Testing Library if useful)
3. Create scalable folder structure exactly like docs/16:
   src/app, assets, components/{common,layout,forms,tables,charts,dialogs,dashboard},
   modules/{dashboard,products,inventory,warehouses,transfers,procurement,suppliers,sales,
   customers,returns,barcode,batch-serial,finance,reports,notifications,users,audit,settings},
   stores, hooks, lib, types, schemas, config, routes, seed, styles
4. Configure path alias @/ → src/
5. Create minimal router shell:
   - / → temporary placeholder landing “STOCKFLOW ERP”
   - /login → temporary placeholder
   - /app → temporary authenticated shell placeholder
6. Add base theme CSS variables (navy/indigo, electric blue, emerald, amber, rose, slate).
7. Ensure npm run dev and npm run build succeed with zero TypeScript errors.

OUT OF SCOPE THIS PHASE
Landing design, auth, stores, modules, seed data.

EXIT CRITERIA
- App runs
- Folder structure exists
- Router works
- DEVELOPMENT_STATUS.md Phase C = complete, next = Phase D
```

---

# PHASE D — Design System & Shared Components

```text
PHASE D — DESIGN SYSTEM AND SHARED COMPONENTS

Build the premium enterprise design system and reusable primitives used by all modules.

BRAND
- Primary Deep Navy/Indigo, Secondary Electric Blue, Accent Emerald
- Warning Amber, Danger Rose, Background Neutral Slate/Off-white
- Light + Dark mode tokens via CSS variables
- Professional typography (not default Inter/Roboto/Arial/system as primary brand face)
- Soft shadows, refined borders, subtle glass where appropriate
- Dense but readable enterprise spacing

IMPLEMENT
1. ThemeProvider + dark/light toggle plumbing
2. shadcn-based primitives: Button, Input, Textarea, Select, Checkbox, Switch, Label,
   Dialog, AlertDialog, Sheet/Drawer, Tabs, Badge, Card, DropdownMenu, Popover,
   Tooltip, Separator, ScrollArea, Avatar, Skeleton
3. Layout primitives: PageHeader, SectionHeader, Stat/KPI card
4. Feedback: EmptyState, ErrorState, LoadingSkeleton, ConfirmDialog
5. PermissionGate component (hide or disable by permission)
6. Enterprise DataTable (TanStack Table) with:
   - global search, sorting, pagination, page size
   - column visibility, row selection
   - bulk action bar slot
   - status badges, row actions menu
   - empty / loading / error states
   - export action slot
   - responsive behavior
7. Form helpers: FormField wrappers for RHF + Zod
8. Chart wrapper components (Recharts) with entrance motion support
9. Motion helpers respecting prefers-reduced-motion
10. Sonner toaster wired in app root
11. A small /app/design-system preview route (dev only is fine) showing tokens + table + dialog

EXIT CRITERIA
Shared components compile and are reusable. No module business logic yet.
Update DEVELOPMENT_STATUS.md → Phase D complete.
```

---

# PHASE E — Premium Public Landing Page

```text
PHASE E — PUBLIC LANDING PAGE (PREMIUM SAAS)

Build an outstanding conversion-focused public landing page at "/".
Quality bar: premium enterprise SaaS (CareSuite-class). This must impress investors/employers.

BRAND
STOCKFLOW ERP — Intelligent Inventory. Seamless Operations.

REQUIRED SECTIONS
1. Animated navigation (logo, Features, Solutions, Security, FAQ, Login, Explore Live Demo)
2. Hero:
   - Brand-first
   - Headline: "Take Complete Control of Your Inventory & Warehouse Operations."
   - Supporting description
   - Primary CTA: Explore Live Demo → /login
   - Secondary CTA: Explore Features → #features
   - Animated ERP dashboard preview (illustrative — clearly labeled demo preview)
3. Trusted-by style illustrative company strip (LABEL as illustrative / demo brands — NOT real clients)
4. Key statistics section
5. Inventory management features
6. Warehouse management features
7. Procurement and order management
8. Real-time analytics showcase
9. Multi-warehouse visualization
10. Barcode and QR capabilities
11. Role-based security showcase (honest: simulated demo MFA/RBAC patterns)
12. Workflow visualization (PO / SO / Transfer)
13. Benefits and business outcomes
14. FAQ
15. Final CTA
16. Premium footer (product, modules, demo, legal/disclaimer that this is a portfolio demo)

DESIGN REQUIREMENTS
- Attractive gradient / subtle animated backgrounds
- Floating dashboard elements
- Scroll-triggered animations (Framer Motion)
- Interactive feature cards
- Mobile menu
- Responsive desktop/tablet/mobile
- No fake customer testimonials presented as verified real clients
- One clear composition in first viewport (brand, headline, support, CTAs, dominant preview)

EXIT CRITERIA
/ looks commercially polished; Demo CTA works; responsive; reduced-motion respected.
Update DEVELOPMENT_STATUS.md → Phase E complete.
```

---

# PHASE F — Authentication & Demo 2FA

```text
PHASE F — AUTHENTICATION AND DEMO ACCESS (FRONTEND-ONLY)

Implement complete simulated authentication UX.

PAGES / SCREENS
1. Login
2. Demo account selection (attractive role cards that auto-fill email + password)
3. Forgot password simulation
4. Reset password simulation
5. Two-factor authentication (6-digit OTP)
6. Profile setup (lightweight post-login optional/completable)
7. Session expired
8. Access denied

DEMO ACCOUNTS (password Demo@123 for all)
- Super Admin — admin@stockflow.demo
- Warehouse Manager — warehouse@stockflow.demo
- Inventory Manager — inventory@stockflow.demo
- Procurement Manager — procurement@stockflow.demo
- Sales Manager — sales@stockflow.demo
- Finance Manager — finance@stockflow.demo
- Operations Manager — operations@stockflow.demo
- Auditor — auditor@stockflow.demo
- Staff / Warehouse Operator — staff@stockflow.demo

2FA SIMULATION
- After successful password check, show OTP screen
- Demo OTP: 123456
- Resend OTP simulation
- OTP expiration simulation
- Verification loading state
- Invalid OTP state
- Successful verification → enter /app
- Remember-device simulation (skip OTP next time on same browser key)

SECURITY RULES
- Credentials only in demo/config (not persisted as plaintext passwords)
- Persist session/token-like demo state only (user id, role, expiry, rememberDevice)
- Show clear portfolio security disclosure on login/2FA
- Wire authStore (Zustand) with persist partialize excluding secrets

ROUTING
- Protected /app/* requires authenticated + 2FA-verified session (unless remember-device)
- Unauthenticated users hitting /app → /login
- Unauthorized later handled with Access Denied page

EXIT CRITERIA
All 9 roles can login → OTP → land in app shell placeholder.
Forgot/reset flows work as simulations.
Update DEVELOPMENT_STATUS.md → Phase F complete.
```

---

# PHASE G — Zustand Stores, Types, Schemas & Seed Data

```text
PHASE G — ZUSTAND DATA ARCHITECTURE + DEMO SEED

Implement the full client-side data layer and rich deterministic demo data.

TYPES + SCHEMAS
Create TypeScript interfaces and Zod schemas for all major entities from docs/08:
User, Role/Permission maps, Product, Category, Brand, UOM, Variant,
Warehouse, Zone, Location, InventoryBalance, StockReservation, StockLedger, StockAdjustment,
Transfer, TransferLine, Supplier, PurchaseRequisition, PurchaseOrder, POLine, GoodsReceipt,
SupplierInvoice, Customer, SalesOrder, SOLine, Shipment, Return, Batch, SerialNumber,
Notification, AuditLog, Settings/CompanyProfile, TaxConfig, Invoice, PaymentRecord.

Every entity: id, createdAt, updatedAt, status where applicable.

STORES (Zustand + persist)
authStore, userStore, productStore, inventoryStore, warehouseStore, locationStore,
supplierStore, procurementStore, salesStore, customerStore, transferStore, batchStore,
serialStore, returnsStore, financeStore, notificationStore, auditStore, settingsStore

Each store: CRUD where relevant, search/filter helpers, bulk update/delete helpers.
Persist safely. Never persist passwords/OTP.

DOMAIN SERVICE STUBS (implement core math helpers now; full workflows continue in later phases)
- calculateAvailable(balance)
- assertTransition(entity, from, to)
- id generators (no duplicate IDs)

SEED DATA (deterministic — docs/15)
Minimums:
- 150+ products
- 15+ categories
- 20+ suppliers
- 30+ customers
- 5+ warehouses
- 10+ zones
- 30+ locations
- 100+ inventory records
- 30+ purchase orders (mixed statuses)
- 40+ sales orders (mixed statuses)
- 20+ stock transfers
- 20+ GRNs
- 20+ stock adjustments
- 30+ batches
- 50+ serial numbers
- 15+ returns
- 20+ notifications
- 50+ audit activities
- 9 demo users

Indian business context: INR, GST/HSN-style fields, Indian addresses/phones.
All FKs valid. Interconnected stories (PO→GRN→stock→transfer→SO→return).
Provide resetDemoData() that restores seed and clears dirty persisted state.

EXIT CRITERIA
App hydrates with rich data; refresh persistence works; reset works.
Update DEVELOPMENT_STATUS.md → Phase G complete.
```

---

# PHASE H — Application Shell & RBAC

```text
PHASE H — APP SHELL + ROLE-BASED ACCESS CONTROL

Build the authenticated ERP chrome and enforce permissions everywhere.

SIDEBAR (role-filtered)
Overview, Products, Inventory, Warehouses, Stock Transfers, Procurement, Suppliers,
Sales Orders, Customers, Returns, Batch & Serial Tracking, Barcode Operations, Finance,
Reports, Notifications, Users & Teams, Audit Logs, Settings

SIDEBAR UX
Expand/collapse, nested nav, active route highlight, icons, tooltips, mobile drawer

TOP NAV
Breadcrumbs, global search, command palette (Ctrl/Cmd+K), notifications bell,
theme switcher, current warehouse selector, profile dropdown, role indicator

RBAC (docs/05)
Roles: Super Admin, Warehouse Manager, Inventory Manager, Procurement Manager,
Sales Manager, Finance Manager, Operations Manager, Auditor, Warehouse Staff

Permission verbs: View, Create, Edit, Delete, Approve, Export, Manage Settings

Enforce at:
- Sidebar visibility
- Route guards
- Page access
- Buttons / row actions / bulk actions
- Approval actions

Rules:
- Super Admin = everything
- Auditor = read-only + export on permitted modules + audit reports
- Warehouse Staff = restricted operational actions, no settings/users/finance admin
- Unauthorized → Access Denied experience (not a silent fail)

Also implement:
- Command palette navigation + quick actions (role-aware)
- Global search across key entities (products, orders, customers, suppliers, warehouses)
- Session-aware profile menu (logout, profile, theme)

Wire routes for all module list pages as shells if module UI not built yet —
BUT prefer empty module frames with PageHeader rather than broken links.
(Full module UIs come in Phase I waves.)

EXIT CRITERIA
Each of 9 roles sees correct menu; blocked routes show Access Denied; shell is polished.
Update DEVELOPMENT_STATUS.md → Phase H complete.
```

---

# PHASE I1 — Foundation Modules (Settings, Users, Audit, Notifications)

```text
PHASE I1 — MODULES: SETTINGS + USERS & TEAMS + AUDIT LOGS + NOTIFICATIONS

Implement fully working frontend modules (not placeholders).

1) SETTINGS
- Company profile, logo upload (local/object URL or base64 demo), business details
- Currency (INR default), timezone, date format, number format
- Units, tax/GST settings
- Warehouse defaults, inventory settings
- Notification preferences
- Theme settings / user preferences
- Demo data reset (confirm dialog)
- Data export / import (JSON of app state — careful validation)
All changes persist via settingsStore + audit entries for important changes.

2) USERS & TEAMS
- User CRUD (demo-safe)
- Profile fields, role assignment, department, warehouse assignment
- Activate/deactivate
- Last activity display
- Password reset simulation
- Session management simulation
Respect RBAC (only privileged roles manage users).

3) AUDIT LOGS
Append-only via application actions:
login/logout, product CUD, stock adjustments, transfers, PO approvals, SO changes,
permission changes, settings changes
Fields: user, action, module, entity, timestamp, previous values, new values, description
UI: search/filter/sort/pagination/export. No edit/delete of audit rows in UI.

4) NOTIFICATIONS & ALERTS
Types: low stock, out of stock, expiry, pending approvals, PO/SO/transfer alerts,
receiving discrepancies, system
Features: read/unread, mark all read, filters, history, preferences
Generate from real events where possible (and seed initial list)

TABLE UX STANDARD (all list pages)
Global search, sorting, pagination, page size, column visibility, row selection,
bulk actions where relevant, status badges, row actions, detail drawer, create/edit modal,
delete confirmation, empty/loading/error, export

EXIT CRITERIA
All four modules fully interactive and persisted.
Update DEVELOPMENT_STATUS.md (I1 complete).
```

---

# PHASE I2 — Products & SKU Management

```text
PHASE I2 — MODULE: PRODUCT AND SKU MANAGEMENT

Full working product module.

FEATURES
- Product listing / create / edit / delete / details
- SKU generation
- Barcode generation + display
- QR code generation + display (react-qr-code)
- Categories + subcategories
- Brands
- Units of measurement
- Product variants
- Product images (local demo upload)
- Descriptions
- Cost price, selling price
- Min stock, max stock, reorder point, reorder quantity
- Tax configuration (GST)
- Supplier mapping
- Warehouse-specific stock view linkage
- Batch tracking flag, serial tracking flag, expiry tracking flag
- Product status (active/inactive/discontinued)
- Import/export (CSV/XLSX)
- Bulk update
- Product duplication

UI
Enterprise table + create/edit dialogs/drawers + detail page
Validations via Zod (unique SKU, prices >= 0, reorder rules, required fields)
RBAC on all actions
Audit on create/update/delete
Toast feedback
Search, filters (category/brand/status), sort, pagination, bulk actions

EXIT CRITERIA
Products available to inventory/procurement/sales selectors via shared store.
Update DEVELOPMENT_STATUS.md (I2 complete).
```

---

# PHASE I3 — Warehouses & Locations

```text
PHASE I3 — MODULE: WAREHOUSE MANAGEMENT + LOCATION HIERARCHY

FEATURES
- Warehouse directory CRUD + details + status
- Warehouse manager assignment
- Capacity + utilization
- Location hierarchy: Zones → Aisles → Racks → Shelves → Bins
- Location capacity + location stock view
- Location transfers (within warehouse if modeled)
- Warehouse activity + performance widgets
- Visual warehouse layout representation (schematic/interactive enough for portfolio)

UI
List + detail + create/edit
Location tree/manager UI
Filters, search, utilization badges
RBAC + audit

DATA
Use seeded 5+ warehouses, 10+ zones, 30+ locations
Utilization derived from inventory/capacity, not hardcoded vanity numbers

EXIT CRITERIA
Warehouses/locations selectable across inventory/transfers/receiving/picking flows.
Update DEVELOPMENT_STATUS.md (I3 complete).
```

---

# PHASE I4 — Inventory Management

```text
PHASE I4 — MODULE: INVENTORY MANAGEMENT

FEATURES
- Stock overview
- Stock by warehouse / location
- Available, reserved, damaged, quarantined, in-transit, safety stock
- Reorder levels / low stock / out of stock views
- Stock adjustments (with reason codes) + confirmation
- Stock reconciliation / cycle counting / physical stock count
- Stock reservation + release (service-level; used by sales)
- Inventory valuation entry points
- Inventory aging view
- Batch/serial/expiry visibility where enabled
- Stock ledger + movement history
- Discrepancy reporting

BUSINESS RULES
- available = onHand - reserved - damaged - quarantined
- Prevent invalid operations (negative available, adjust without reason, etc.)
- Adjustments write ledger + audit + notifications when thresholds crossed
- All values from Zustand, never hardcoded dashboard fakes

UI
KPI cards, filters (warehouse/category), enterprise tables, adjustment modal,
ledger drawer, empty/error/loading states

EXIT CRITERIA
Inventory numbers consistent after refresh; adjustments persist and affect available.
Update DEVELOPMENT_STATUS.md (I4 complete).
```

---

# PHASE I5 — Suppliers & Procurement

```text
PHASE I5 — MODULES: SUPPLIERS + PROCUREMENT / PURCHASING

SUPPLIERS
- Supplier CRUD, contacts, addresses
- Tax info (GSTIN), payment terms, credit limits
- Documents (demo metadata)
- Product associations
- Purchase history
- Scorecards / performance analytics

PROCUREMENT
- Purchase requisitions
- Purchase orders + line items + revisions
- PO approval workflow
- Goods receipt notes (GRN)
- Partial receiving + complete receiving
- Purchase returns entry points
- Supplier invoices + payment status simulation
- Procurement analytics widgets

PO STATUS WORKFLOW
Draft → Submitted → Approved → Ordered → Partially Received → Received → Closed
Also: Rejected, Cancelled paths

RECEIVING RULES
- Receiving increases warehouse stock via domain service
- Partial receive allowed
- Discrepancy handling
- Ledger + audit + notifications
- Cannot receive more than outstanding without controlled over-receive rule (document + enforce)

UI
Tables, approval actions (RBAC Approve), GRN screens, detail drawers, confirmations

EXIT CRITERIA
Approve + receive a PO and see inventory increase correctly.
Update DEVELOPMENT_STATUS.md (I5 complete).
```

---

# PHASE I6 — Customers & Sales Order Fulfillment

```text
PHASE I6 — MODULES: CUSTOMERS + SALES & ORDER FULFILLMENT

CUSTOMERS
- Customer CRUD
- Contacts, billing + shipping addresses
- Categories, credit limits, payment terms
- Sales history, outstanding balance
- Customer analytics

SALES ORDERS
- Create/edit orders + line items
- Order confirmation
- Stock reservation on confirm/reserve step
- Picking → Packing → Dispatch
- Shipment tracking simulation
- Delivery confirmation
- Sales returns entry
- Refund simulation
- Invoice generation (frontend)
- Order history

SO STATUS WORKFLOW
Draft → Confirmed → Reserved → Picking → Packed → Shipped → Delivered → Closed
Also cancellation + returns

STOCK RULES
- Reserve against available stock (fail if insufficient)
- Ship deducts physical/on-hand and clears reservation appropriately
- Never allow oversell of available stock
- All via domain services + ledger + audit + notifications

UI
Full table/detail/workflow action buttons by status and role
Pick/pack lists, shipment panel, invoice preview/download (PDF)

EXIT CRITERIA
Create SO → reserve → pick → pack → ship → deliver updates stock correctly end-to-end.
Update DEVELOPMENT_STATUS.md (I6 complete).
```

---

# PHASE I7 — Stock Transfers

```text
PHASE I7 — MODULE: STOCK TRANSFER MANAGEMENT

FEATURES
- Create transfer (source WH, destination WH, items, qty)
- Transfer requests
- Approval workflow
- Dispatch
- In-transit status
- Receive stock (full + partial)
- Transfer discrepancy
- Cancel transfer
- Transfer history

STATUS FLOW
Requested → Approved → Dispatched → In Transit → Partially Received → Received
Also Discrepancy / Cancelled

CRITICAL STOCK RULES
- On dispatch: decrease source on-hand / move to in-transit (do NOT add destination yet)
- On receive: decrease in-transit, increase destination
- NEVER duplicate stock
- Partial receiving supported
- RBAC for approve/dispatch/receive
- Ledger + audit + notifications

UI
Create wizard/modal, approval actions, receive dialog, discrepancy form, timeline

EXIT CRITERIA
Transfer E2E across two seeded warehouses with correct balances before/after.
Update DEVELOPMENT_STATUS.md (I7 complete).
```

---

# PHASE I8 — Batch, Serial & Returns

```text
PHASE I8 — MODULES: BATCH & SERIAL + RETURNS MANAGEMENT

BATCH & SERIAL
- Batch creation (qty, mfg date, expiry, supplier batch ref, location, status)
- Serial number registration + uniqueness
- Serial history
- Expiry alerts
- Recall simulation
- Traceability views (where used / movements)
- Tie into products flagged for batch/serial/expiry

RETURNS
Support customer returns and supplier returns:
- Return authorization
- Return reasons
- Inspection
- Dispositions: Restock / Damaged / Quarantine
- Refund simulation
- Replacement workflow simulation
- Stock updates based on disposition via domain service
- Ledger + audit + notifications

UI
Tables, detail drawers, inspection forms, confirmations, expiry KPI/alerts

EXIT CRITERIA
Return restock increases available; damaged goes to damaged; serial/batch constraints enforced.
Update DEVELOPMENT_STATUS.md (I8 complete).
```

---

# PHASE I9 — Barcode/QR Ops + Finance/Valuation

```text
PHASE I9 — MODULES: BARCODE & QR OPERATIONS + FINANCE / VALUATION

BARCODE & QR OPERATIONS
- Barcode display
- QR generation
- Product scanning simulation
- SKU lookup, stock lookup, location lookup
- Receiving scan simulation
- Picking scan simulation
- Transfer scan simulation
- Stock adjustment scan simulation
- Camera scanning ONLY if browser API + permission available
- ALWAYS provide manual input fallback
- Successful scans navigate/fill real forms and can trigger real lookups against Zustand

FINANCE & INVENTORY VALUATION
- Inventory valuation views
- FIFO valuation simulation
- Weighted average valuation simulation
- Stock adjustment values
- Purchase costs + cost history
- Write-offs
- Inventory aging
- Financial summaries
- Invoice records + payment tracking simulation
CLEAR UI/docs note: valuation methods are FRONTEND SIMULATIONS

EXIT CRITERIA
Scan simulations work with manual entry; valuation screens compute from state.
Update DEVELOPMENT_STATUS.md (I9 complete).
```

---

# PHASE I10 — Executive Dashboard

```text
PHASE I10 — MODULE: EXECUTIVE DASHBOARD

Build enterprise operations dashboard using LIVE Zustand selectors (no hardcoded KPIs).

KPI CARDS
Total inventory value, total SKUs, total warehouses, total available stock,
low-stock items, out-of-stock items, pending POs, pending SOs,
inventory turnover, order fulfillment rate, stock accuracy, warehouse utilization

CHARTS (Recharts)
Inventory value trends, stock movement trends, sales vs purchases,
warehouse utilization, inventory by category, top-selling products,
low-stock overview, PO status breakdown, SO status breakdown

FEATURES
Date filters, warehouse filters, category filters, custom date ranges,
quick actions, recent activities, notifications/alerts panel, operational summaries

Motion: elegant card/chart entrances; reduced-motion safe

EXIT CRITERIA
Changing filters or completing a PO/SO/transfer changes dashboard numbers after navigation/refresh.
Update DEVELOPMENT_STATUS.md (I10 complete; Phase I overall complete if all I1–I10 done).
```

---

# PHASE J — Cross-Module Business Logic Hardening

```text
PHASE J — CROSS-MODULE DOMAIN SERVICES + CONSISTENCY

Harden transactional business logic so all modules share one source of truth.

IMPLEMENT / COMPLETE DOMAIN SERVICES
1. procurementService.receiveGRN / partialReceive
2. salesService.confirm / reserve / pick / pack / ship / deliver / cancel
3. transferService.approve / dispatch / receive / cancel / discrepancy
4. inventoryService.adjust / reserve / release / cycleCount
5. returnsService.inspect / disposition
6. notificationService.emitFromEvent
7. auditService.record (append-only)
8. valuationService.fifo / weightedAverage (simulation)

INVARIANTS TO ENFORCE + TEST (Vitest)
- available formula always holds
- no negative available from normal flows
- transfer never duplicates stock
- SO cannot reserve more than available
- PO cannot uncontrolled over-receive
- status transitions only allow valid next states
- permissions checked in services for sensitive actions
- every critical mutation writes audit (+ notifications when applicable)

UI CHECK
Replace any remaining direct multi-store mutations in components with service calls.

EXIT CRITERIA
Unit tests pass for critical flows; manual E2E paths remain consistent after refresh.
Update DEVELOPMENT_STATUS.md → Phase J complete.
```

---

# PHASE K — Reports, Exports, Charts & Notification Polish

```text
PHASE K — REPORTS CENTER + EXPORTS + ANALYTICS POLISH

REPORTS (all from real Zustand state)
Inventory summary, inventory valuation, stock movement, low-stock, out-of-stock,
inventory aging, warehouse performance, warehouse utilization, purchase report,
supplier performance, sales report, customer report, stock adjustment report,
transfer report, batch expiry report, serial number report, returns report,
order fulfillment report, audit report

EACH REPORT MUST SUPPORT
Date / warehouse / category filters (as applicable), search, sorting, pagination,
chart visualization where useful, CSV export, Excel export (xlsx), PDF export (jsPDF),
printable layout, RBAC Export permission

Also polish:
- Dashboard charts consistency with reports
- Notification center filters/preferences
- Export buttons on major module tables

EXIT CRITERIA
Exports download real files with real rows; charts reflect filters.
Update DEVELOPMENT_STATUS.md → Phase K complete.
```

---

# PHASE L — Motion, Responsiveness & Accessibility

```text
PHASE L — ANIMATIONS, RESPONSIVE UX, ACCESSIBILITY

FRAMER MOTION (elegant, not excessive)
Page transitions, sidebar animations, modal/drawer transitions, dropdown animations,
dashboard card entrances, chart entrances, hover interactions, loading skeletons,
toast polish, landing page animations
Respect prefers-reduced-motion everywhere.

RESPONSIVE
Desktop, laptop, tablet, mobile
Collapsible sidebar + mobile drawer
Dense tables adapt (horizontal scroll / prioritized columns / detail drawers)

ACCESSIBILITY
Semantic HTML, keyboard navigation, visible focus, dialog labeling,
color contrast, screen-reader labels, skip-to-content if needed

Also verify:
Theme toggle polish, command palette keyboard UX, form error announcements

EXIT CRITERIA
No major a11y blockers on login/landing/dashboard/tables; mobile usable for core flows.
Update DEVELOPMENT_STATUS.md → Phase L complete.
```

---

# PHASE M — Full QA, Bug Fix & Acceptance Sign-off

```text
PHASE M — FULL QUALITY ASSURANCE AND HARDENING

Run complete QA against docs/17 and docs/19.

REQUIRED CHECKS
- Authentication + demo role selector + 2FA
- All 9 roles RBAC (sidebar/routes/buttons)
- CRUD across major modules
- Persistence after refresh
- Demo reset restores deterministic seed
- Cross-module updates (PO receive, SO ship, transfer receive, returns)
- Stock calculations + valuation simulations
- Approval workflows
- Form validation
- Filters / sorting / pagination
- CSV/XLSX/PDF exports
- Responsive layouts
- Theme switching
- Notifications + audit logs
- Landing page CTAs
- No broken routes / missing imports
- No TypeScript errors
- No console errors on happy paths
- No nonfunctional controls
- No invalid demo FK references

AUTOMATED
Expand Vitest coverage for business logic and critical workflows.

FIX ALL BLOCKERS found in this phase.
Update DEVELOPMENT_STATUS.md with final acceptance checklist results.
Project is complete only when docs/19 acceptance criteria are satisfied.
```

---

# OPTIONAL PHASE N — Portfolio Polish Pass

```text
PHASE N — FINAL PORTFOLIO POLISH (OPTIONAL)

- README with demo accounts, screenshots, architecture summary, security disclosure
- Performance pass (code splitting for heavy routes, memo where needed)
- Empty-state illustrations consistency
- Microcopy pass (enterprise tone)
- Ensure illustrative landing logos/stats labeled as demo
- Final visual QA in light and dark mode
- Record a short demo walkthrough script for interviews
```

---

# Suggested paste order (from scratch)

| Step | Paste |
|------|-------|
| 1 | Prompt 0 + Phase A |
| 2 | Prompt 0 + Phase B *(skip if docs already exist)* |
| 3 | Prompt 0 + Phase C |
| 4 | Prompt 0 + Phase D |
| 5 | Prompt 0 + Phase E |
| 6 | Prompt 0 + Phase F |
| 7 | Prompt 0 + Phase G |
| 8 | Prompt 0 + Phase H |
| 9 | Prompt 0 + Phase I1 |
| 10 | Prompt 0 + Phase I2 |
| 11 | Prompt 0 + Phase I3 |
| 12 | Prompt 0 + Phase I4 |
| 13 | Prompt 0 + Phase I5 |
| 14 | Prompt 0 + Phase I6 |
| 15 | Prompt 0 + Phase I7 |
| 16 | Prompt 0 + Phase I8 |
| 17 | Prompt 0 + Phase I9 |
| 18 | Prompt 0 + Phase I10 |
| 19 | Prompt 0 + Phase J |
| 20 | Prompt 0 + Phase K |
| 21 | Prompt 0 + Phase L |
| 22 | Prompt 0 + Phase M |
| 23 | Optional Prompt 0 + Phase N |

---

# One-line resume helper

```text
Continue STOCKFLOW ERP. Read DEVELOPMENT_STATUS.md and docs/00-documentation-index.md.
Paste/apply the next incomplete phase from docs/23-phase-wise-prompts-full.md only.
Frontend-only. Update DEVELOPMENT_STATUS.md when exit criteria pass.
```
