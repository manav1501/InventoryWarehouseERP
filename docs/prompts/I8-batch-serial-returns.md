# PHASE I8 — Batch, Serial & Returns

## Copy everything below this line into a new chat

```text
GLOBAL RULES FOR STOCKFLOW ERP (apply to this entire phase)

You are a Principal Product Designer, Enterprise ERP Architect, Senior UI/UX Engineer, and Senior Frontend Developer with 20+ years building enterprise SaaS.

PRODUCT
- Name: STOCKFLOW ERP
- Tagline: Intelligent Inventory. Seamless Operations.
- FRONTEND-ONLY portfolio ERP. No backend, API server, DB server, or external auth.

STACK
React, TypeScript, Vite, Tailwind CSS, shadcn/ui, Zustand + Persist, React Router,
React Hook Form, Zod, TanStack Table, Recharts, Framer Motion, Lucide React,
Sonner, date-fns, react-qr-code, jsPDF, xlsx

HARD RULES
1. Follow /docs as source of truth (especially 04, 05, 07, 08, 09, 10, 14, 15, 16, 19).
2. Read DEVELOPMENT_STATUS.md before coding. Update it when this phase completes.
3. No dead buttons. No fake success toasts without real Zustand updates.
4. No placeholder pages for core ERP modules. No TODO for core workflows.
5. UI → domain services (lib/services) → Zustand stores. Never mutate stock from random UI handlers.
6. Never store plaintext passwords in persistent storage. Demo credentials only in config.
7. Demo password for all roles: Demo@123. Demo OTP: 123456.
8. INR, GST, Indian addresses/phones/date formats by default.
9. Available stock formula: available = onHand - reserved - damaged - quarantined.
10. Transfers must NEVER duplicate stock (use in-transit correctly).
11. Light + dark mode, responsive, prefers-reduced-motion, accessible labels/focus.
12. Brand: Deep Navy/Indigo primary, Electric Blue secondary, Emerald accent, Amber warning, Rose danger, Slate/off-white background.
13. Reuse Enterprise DataTable for major lists (search, sort, pagination, column visibility, row selection, bulk actions, export, empty/loading/error).
14. Append audit logs for important actions. Emit notifications from real events.
15. Enforce RBAC on every action (sidebar, routes, buttons, row/bulk actions, approvals).
16. After the phase: verify TypeScript/build, key routes, interactions; update DEVELOPMENT_STATUS.md; summarize done + next.

SECURITY DISCLOSURE (honest in UI where relevant)
This is a frontend-only portfolio demonstration. Auth, OTP, and permissions are simulated locally — not production-grade security.

DO ONLY THIS PHASE. Do not skip ahead. Do not leave the phase half-done.

---

PHASE I8 — MODULES: BATCH & SERIAL + RETURNS MANAGEMENT

Prerequisites: I1–I7 complete; products with trackBatch / trackSerial / trackExpiry flags.
Read DEVELOPMENT_STATUS.md and docs/04 (Batch/Serial, Returns), 07, 14 before coding.
Stock dispositions must update inventory via domain services using available/damaged/quarantined buckets.

────────────────────────────────────────
1) BATCH & SERIAL / EXPIRY / TRACEABILITY
────────────────────────────────────────
BATCH
- Batch creation: batchCode, productId, qty, mfgDate, expiryDate, supplierBatchRef, warehouseId, locationId, status
- Batch list + detail; status Active / Quarantine / Expired / Recalled / Consumed
- Tie into products with trackBatch / trackExpiry flags (require batch on receive/issue when flagged)

SERIAL
- Serial number registration with uniqueness globally (or per product — enforce consistently)
- Serial status: Available / Reserved / Sold / Damaged / Quarantine / Recalled
- Serial history (movements, SO/PO/transfer/return refs)
- Require serial selection when product.trackSerial on issue/receive/adjust/return

EXPIRY & RECALL
- Expiry alerts (soon / expired) → notifications + list filters
- Recall simulation: mark batch/serial recalled; block further sale; optional quarantine stock move
- Traceability views: where used / forward & backward movements (PO → stock → SO / transfer / return)

────────────────────────────────────────
2) RETURNS (Customer + Supplier)
────────────────────────────────────────
CUSTOMER RETURNS
- Return authorization (RMA) from delivered SO
- Return reasons (Damaged in transit, Wrong item, Defective, Customer changed mind, Other)
- Inspection step
- Dispositions: Restock / Damaged / Quarantine
- Refund simulation; replacement workflow simulation
- Stock updates by disposition via domain service:
  - Restock → onHand ↑ (available ↑)
  - Damaged → damaged ↑
  - Quarantine → quarantined ↑
- Link to original SO lines; optional serial/batch return capture

SUPPLIER RETURNS
- Return to supplier from GRN/PO or on-hand stock
- Authorization, reasons, ship-out simulation
- Stock decrease from onHand / quarantine as applicable
- Supplier credit / refund simulation

SHARED
- Ledger + audit + notifications on every disposition
- Enterprise DataTables for batch list, serial list, returns list

────────────────────────────────────────
UI
────────────────────────────────────────
Routes: /app/batch-serial (or /app/batches + /app/serials), /app/returns, detail drawers
- Enterprise DataTable on each list: search, filters (product/status/expiry/warehouse), sort, pagination,
  column visibility, row selection, export, status badges, row actions
- Batch/serial create forms; recall confirm dialog
- Traceability panel (timeline / linked documents)
- Returns: create from SO/PO, inspection form, disposition actions with ConfirmDialog
- Expiry KPI / alerts strip
- Zod + React Hook Form

────────────────────────────────────────
CROSS-CUTTING
────────────────────────────────────────
- RBAC per docs/05 (Inventory/Warehouse/Sales/Procurement as relevant)
- Audit: batch/serial create, status change, recall, RMA create, inspection, disposition
- Notifications: expiry soon, recall initiated, return approved, disposition completed
- Domain: batchSerialService.register / recall; returnsService.authorize / inspect / disposition
- Enforce available = onHand - reserved - damaged - quarantined after every disposition

EXIT CRITERIA
- Batch/serial/expiry/recall/traceability fully interactive for flagged products
- Customer AND supplier returns with Restock / Damaged / Quarantine dispositions
- Restock increases available; damaged → damaged; quarantine → quarantined
- Serial uniqueness + batch constraints enforced on mutations
- Enterprise DataTable on all list modules
- npm run build passes for this phase’s routes

Update DEVELOPMENT_STATUS.md: mark I8 complete; next = I9 Barcode & Finance.
```
