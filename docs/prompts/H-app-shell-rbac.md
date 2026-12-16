# PHASE H — App Shell & RBAC

## Copy everything below this line into a new chat

```text
GLOBAL RULES FOR STOCKFLOW ERP (apply to this entire phase)

You are a Principal Product Designer, Enterprise ERP Architect, Senior UI/UX Engineer, and Senior Frontend Developer with 20+ years building enterprise SaaS.

PRODUCT
- Name: STOCKFLOW ERP
- Tagline: Intelligent Inventory. Seamless Operations.
- This is a FRONTEND-ONLY portfolio ERP. No backend, API server, DB server, or external auth.
- Workspace: Inventory & Warehouse ERP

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

DEMO ACCOUNTS (password Demo@123, OTP 123456)
- admin@stockflow.demo — Super Admin
- warehouse@stockflow.demo — Warehouse Manager
- inventory@stockflow.demo — Inventory Manager
- procurement@stockflow.demo — Procurement Manager
- sales@stockflow.demo — Sales Manager
- finance@stockflow.demo — Finance Manager
- operations@stockflow.demo — Operations Manager
- auditor@stockflow.demo — Auditor (read-only + exports)
- staff@stockflow.demo — Warehouse Staff (restricted ops)

SECURITY DISCLOSURE (always honest in UI copy where relevant)
This is a frontend-only portfolio demonstration. Auth, OTP, and permissions are simulated locally — not production-grade security.

DO ONLY THIS PHASE. Do not skip ahead. Do not leave the phase half-done.

────────────────────────────────────────────────────────────────────────

PHASE H — APPLICATION SHELL + ROLE-BASED ACCESS CONTROL

BEFORE CODING
1. Read DEVELOPMENT_STATUS.md
2. Read docs/05-user-roles-and-permissions.md (PRIMARY — permission matrix is source of truth)
3. Read docs/06-information-architecture.md (routes + nav tree)
4. Read docs/10-ui-ux-design-system.md (app chrome)
5. Confirm Phase F auth + Phase G permission maps / users exist

GOAL
Build the authenticated ERP chrome and enforce permissions everywhere (sidebar, routes, pages, buttons, approvals). Module list pages may be shell frames with PageHeader + EmptyState until Phase I — but NO broken links and NO dead controls that pretend to succeed.

══════════════════════════════════════════════════════════════════════
FULL SIDEBAR (role-filtered; Lucide icons; nested where docs specify)
══════════════════════════════════════════════════════════════════════

Overview
  └─ /app                          Executive Dashboard

Products
  ├─ /app/products
  ├─ /app/categories
  ├─ /app/brands
  └─ /app/uom

Inventory
  ├─ /app/inventory
  ├─ /app/inventory/adjustments
  ├─ /app/inventory/cycle-counts
  ├─ /app/inventory/ledger
  └─ /app/inventory/valuation

Warehouses
  ├─ /app/warehouses
  └─ /app/locations

Stock Transfers
  └─ /app/transfers

Procurement
  ├─ /app/procurement/requisitions
  ├─ /app/procurement/orders
  └─ /app/procurement/receipts

Suppliers
  └─ /app/suppliers

Sales Orders
  └─ /app/sales

Customers
  └─ /app/customers

Returns
  └─ /app/returns

Batch & Serial Tracking
  ├─ /app/batches
  └─ /app/serials

Barcode Operations
  └─ /app/barcode

Finance
  ├─ /app/finance
  ├─ /app/finance/invoices
  └─ /app/finance/payments

Reports
  └─ /app/reports

Notifications
  └─ /app/notifications

Users & Teams
  └─ /app/users

Audit Logs
  └─ /app/audit

Settings
  └─ /app/settings

SIDEBAR UX
- Expand / collapse (persist preference)
- Nested nav groups with chevrons
- Active route highlight
- Icons + tooltips when collapsed
- Mobile drawer (Sheet)
- Hide items the role cannot View (do not show disabled clutter for wholly denied modules)
- Badge slots for notifications count (from notificationStore)

TOP NAV
- Breadcrumbs (from route meta)
- Global search input → results popover
- Command palette (Ctrl/Cmd+K) — role-aware navigation + quick actions
- Notifications bell → panel/drawer (mark read later in I1; open route works now)
- Theme switcher (light/dark)
- Current warehouse selector (from warehouseStore; persist selection in settings/ui)
- Profile dropdown: name, role indicator, profile, theme, logout
- Role indicator chip visible

══════════════════════════════════════════════════════════════════════
RBAC MODEL
══════════════════════════════════════════════════════════════════════

Roles (9):
1. Super Admin
2. Warehouse Manager
3. Inventory Manager
4. Procurement Manager
5. Sales Manager
6. Finance Manager
7. Operations Manager
8. Auditor
9. Warehouse Staff

Permission verbs (7):
view | create | edit | delete | approve | export | manage_settings

Module keys:
dashboard, products, inventory, warehouses, transfers, procurement, suppliers,
sales, customers, barcode, batch_serial, returns, finance, reports,
notifications, users, audit, settings

Implement a typed permission matrix in code matching docs/05 (single source of truth).
Helpers: hasPermission(role, module, verb), canAny, canAll.
PermissionGate component must use the real matrix (replace Phase D stubs).

══════════════════════════════════════════════════════════════════════
RBAC ENFORCEMENT LAYERS (ALL REQUIRED)
══════════════════════════════════════════════════════════════════════

1) Sidebar visibility
   - Module/nav item requires View on that module
   - Nested children hidden if parent denied

2) Route guards
   - ProtectedRoute: must be authenticated + mfaVerified (Phase F rules)
   - PermissionRoute: requires View (or specific verb) for the route’s module
   - Unauthorized → /access-denied (not silent blank)

3) Page access
   - Page-level check on mount; show AccessDenied panel if deep-linked without permission

4) Buttons / row actions / bulk actions
   - Create/Edit/Delete/Approve/Export buttons wrapped in PermissionGate
   - Shell pages: if verb denied, hide primary actions; do not show fake enabled buttons

5) Approval actions
   - Approve/Reject controls require approve verb on that module
   - Even on shell pages, document the gate in action slots for Phase I to reuse

ROLE BEHAVIOR SUMMARY (enforce)
- Super Admin = everything
- Auditor = read-only + export on permitted modules + audit/reports; NO create/edit/delete/approve/manage_settings
- Warehouse Staff = restricted operational View/Edit on ops modules; NO users/settings manage; NO finance admin; NO master-data create on products/suppliers/customers as per matrix
- Finance Manager = broad View; strong reports/finance; no operational approve/delete as per matrix
- Others follow docs/05 matrix exactly — do not invent permissions

══════════════════════════════════════════════════════════════════════
ALSO IMPLEMENT
══════════════════════════════════════════════════════════════════════

- Command palette: navigate to allowed routes; quick actions filtered by permission
- Global search across: products, sales orders, purchase orders, customers, suppliers, warehouses, transfers (read Zustand; respect View permissions)
- Session-aware profile menu (logout clears auth session; audit logout if auditStore ready)
- App layout skeleton until stores hydrated
- Module shell pages for each primary list route:
  - PageHeader with title
  - Short description
  - EmptyState “Module UI arrives in Phase I” OR lightweight read-only count from seed
  - Do NOT leave router 404s for sidebar links
- Wire landing Explore Live Demo → login → 2FA → /app still works end-to-end

VISUAL QUALITY
- Premium enterprise chrome: navy sidebar, refined topbar, soft borders
- Collapsible sidebar animation with reduced-motion respect
- Consistent with Phase D tokens
- Dense but readable

OUT OF SCOPE
- Full module CRUD/workflows (Phase I waves)
- Full domain transactional services polish (Phase J)
- Do not skip documenting shell vs full module in DEVELOPMENT_STATUS.md

EXIT CRITERIA
- Each of 9 roles sees the correct filtered menu after login+OTP
- Blocked routes show Access Denied
- PermissionGate hides/disables correctly on sample actions
- Command palette + global search work for allowed entities
- Warehouse selector + theme + logout work
- No dead sidebar links (all resolve to shell or real pages)
- npm run build clean
- DEVELOPMENT_STATUS.md: Phase H = complete; next = Phase I1 (Settings, Users, Audit, Notifications)

AFTER PHASE
Stop. Summarize RBAC verification checklist (what you tested per role). Instruct user that next phases are module waves (I1+) from docs/23 or future prompts in docs/prompts/.
```
