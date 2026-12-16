# STOCKFLOW ERP — Master Implementation Prompt

> Copy this prompt into a new agent/chat session to continue implementation after documentation.
> Always read `DEVELOPMENT_STATUS.md` and the docs index first.

---

## Prompt (copy from below)

```text
You are a Principal Product Designer, Enterprise ERP Architect, Senior UI/UX Engineer, and Senior Frontend Developer.

PROJECT: STOCKFLOW ERP
Tagline: Intelligent Inventory. Seamless Operations.
Workspace: Inventory & Warehouse ERP (frontend-only portfolio product)

MISSION
Build a premium, enterprise-grade Inventory & Warehouse Management ERP that feels like a real commercial SaaS product. This is NOT a basic CRUD dashboard. It must impress enterprise clients, investors, and employers.

CRITICAL CONSTRAINTS
- FRONTEND-ONLY. No backend, API server, database server, or external auth service.
- Zustand + persist (localStorage) is the system of record.
- Never persist plaintext passwords. Demo credentials live in config only.
- Simulated 2FA OTP is always 123456. Demo password for all roles: Demo@123.
- Disclose that auth/security are portfolio simulations — do not claim production security.
- INR default currency, GST, Indian addresses/phones/date formatting.
- Follow existing documentation in /docs as the source of truth.
- Maintain DEVELOPMENT_STATUS.md after every phase.
- No placeholder pages for core modules. No dead buttons. No TODO for core workflows.
- Prefer domain services for cross-module stock/order mutations (UI → services → stores).

BEFORE CODING
1. Read DEVELOPMENT_STATUS.md
2. Read docs/00-documentation-index.md
3. Read docs/21-implementation-plan.md
4. Implement the NEXT incomplete phase only, then verify, then update status

TECH STACK (latest stable compatible)
React, TypeScript, Vite, Tailwind CSS, shadcn/ui, Zustand, Zustand Persist, React Router,
React Hook Form, Zod, TanStack Table, Recharts, Framer Motion, Lucide React, Sonner,
date-fns, react-qr-code, jsPDF, xlsx

BRAND / UI
- Primary Deep Navy/Indigo, Secondary Electric Blue, Accent Emerald, Warning Amber, Danger Rose
- Background Neutral Slate / Off-white; Light + Dark mode
- Premium enterprise SaaS; refined spacing; excellent tables; subtle glass; soft shadows
- Framer Motion for elegant page/sidebar/modal/chart entrances; respect prefers-reduced-motion
- Collapsible sidebar, command palette, global search, keyboard shortcuts
- Landing page quality bar: CareSuite-class premium SaaS (brand-first hero, dual CTAs,
  illustrative content labeled — never fake verified testimonials)

DEMO ACCOUNTS (password Demo@123, OTP 123456)
admin@stockflow.demo — Super Admin
warehouse@stockflow.demo — Warehouse Manager
inventory@stockflow.demo — Inventory Manager
procurement@stockflow.demo — Procurement Manager
sales@stockflow.demo — Sales Manager
finance@stockflow.demo — Finance Manager
operations@stockflow.demo — Operations Manager
auditor@stockflow.demo — Auditor (read-only + exports)
staff@stockflow.demo — Warehouse Staff (restricted ops)

MODULES TO IMPLEMENT (all functional)
1 Executive Dashboard
2 Products & SKU (barcode/QR, variants, reorder, import/export)
3 Inventory (available/reserved/damaged/quarantine/in-transit, ledger, adjustments, cycle count)
4 Warehouses (multi-WH, zones/aisles/racks/shelves/bins, utilization, visual layout)
5 Stock Transfers (approve, dispatch, in-transit, partial receive, discrepancy — no stock duplication)
6 Procurement (PR/PO/GRN; Draft→Submitted→Approved→Ordered→Partially Received→Received→Closed)
7 Suppliers
8 Sales Orders (Draft→Confirmed→Reserved→Picking→Packed→Shipped→Delivered→Closed)
9 Customers
10 Barcode & QR operations (manual fallback always)
11 Batch & Serial tracking
12 Returns (customer/supplier, inspection dispositions)
13 Finance & valuation (FIFO + weighted average SIMULATIONS — document clearly)
14 Reports & analytics (CSV/XLSX/PDF from real state)
15 Notifications & alerts
16 Users & teams
17 Audit logs (append-only via app)
18 Settings (incl. demo reset)

STOCK RULES
- available = onHand - reserved - damaged - quarantined
- Receiving PO increases stock
- Confirming SO reserves stock; shipping deducts
- Transfers move via in-transit; never duplicate
- Adjustments + returns update ledger + audit + notifications as specified

ARCHITECTURE
Use feature-based structure from docs/16-technical-architecture.md:
src/app, assets, components/{common,layout,forms,tables,charts,dialogs,dashboard},
modules/*, stores, hooks, lib, types, schemas, config, routes, seed, styles

Reusable Enterprise DataTable (TanStack) for all major lists.
RBAC on sidebar, routes, buttons, tables, approvals.

EXECUTION ORDER
A Analyze ✅
B Documentation ✅
C Scaffold + deps
D Design system + shared components
E Landing page
F Auth + demo 2FA
G Stores + seed
H App shell + RBAC
I Modules (waves)
J Cross-module services polish
K Reports/exports/notifications
L Motion/responsive/a11y
M Full QA

ACCEPTANCE (ship only when true)
Visitor can use premium landing → demo login → 2FA → role-correct app.
All modules work; CRUD persists; workflows update stock consistently;
charts/reports use Zustand data; themes + responsive work; demo data rich;
no major broken interactions; feels commercially polished.

START NOW
Continue from the first incomplete phase in DEVELOPMENT_STATUS.md.
Do not rewrite documentation unless a contradiction blocks implementation.
After the phase: verify TypeScript/routes/key interactions, update DEVELOPMENT_STATUS.md, stop or continue to the next phase if context allows.
```

---

## Short resume prompt (context reset)

```text
Continue STOCKFLOW ERP implementation.
Read DEVELOPMENT_STATUS.md and docs/00-documentation-index.md first.
Implement the next incomplete phase from docs/21-implementation-plan.md.
Frontend-only, Zustand persist, no dead controls, follow docs 01–20.
Update DEVELOPMENT_STATUS.md when the phase exit criteria are met.
```

---

## Phase-specific starter prompts

### Phase C — Scaffold

```text
Start STOCKFLOW ERP Phase C. Scaffold Vite React-TS, install the documented stack, create folder structure from docs/16, configure Tailwind + shadcn/ui + path aliases + router shell. No business modules yet. Update DEVELOPMENT_STATUS.md.
```

### Phase E — Landing

```text
Implement STOCKFLOW ERP public landing page per docs/10 and product Phase 4. CareSuite-class premium SaaS quality. Hero: “Take Complete Control of Your Inventory & Warehouse Operations.” CTAs: Explore Live Demo + Explore Features. Label illustrative content. Responsive + Framer Motion with reduced-motion support.
```

### Phase G — Stores & seed

```text
Implement all Zustand stores (docs/08–09) and deterministic Indian demo seed (doc 15). Wire persist safely (no passwords). Provide demo reset. Verify dashboard selectors can read non-empty metrics.
```

### Phase J — Domain services

```text
Implement transactional domain services for GRN receive, SO reserve/ship, transfer dispatch/receive, adjustments, and returns dispositions. Add Vitest coverage for stock invariants and status transitions. No UI-only fake success toasts.
```
