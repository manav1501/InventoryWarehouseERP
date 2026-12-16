# PHASE I9 — Barcode/QR Operations & Finance/Valuation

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

PHASE I9 — MODULES: BARCODE & QR OPERATIONS + FINANCE / VALUATION

Prerequisites: I1–I8 complete (products with barcodes, inventory ledger, PO/SO costs).
Read DEVELOPMENT_STATUS.md and docs/04 (Barcode, Finance), 13, 14 before coding.
Valuation methods are FRONTEND SIMULATIONS — label clearly in UI.

────────────────────────────────────────
1) BARCODE & QR OPERATIONS
────────────────────────────────────────
- Barcode display for products (and locations if coded)
- QR generation via react-qr-code (SKU / product id / location code)
- Product scanning simulation workstation
- Lookups against Zustand: SKU lookup, stock lookup, location lookup
- Receiving scan simulation (fill GRN lines / jump to receive flow)
- Picking scan simulation (fill pick list / confirm pick qty)
- Transfer scan simulation (identify item for transfer receive/dispatch)
- Stock adjustment scan simulation (prefill adjustment modal)
- Camera scanning ONLY if browser BarcodeDetector / getUserMedia available AND permission granted
- ALWAYS provide manual input fallback (text field + Enter) — camera is optional enhancement
- Successful scans must navigate or fill real forms and trigger real lookups — no dead demo theater
- Scan history panel (recent scans session-local or store)

────────────────────────────────────────
2) FINANCE & INVENTORY VALUATION
────────────────────────────────────────
CLEAR UI BANNER / DOCS NOTE:
“Valuation methods (FIFO / Weighted Average Cost) are frontend simulations for portfolio demonstration — not audited accounting.”

Implement:
- Inventory valuation views (by warehouse, category, product) in INR (en-IN)
- FIFO valuation SIMULATION (layers from receipts / cost history)
- Weighted Average Cost (WAC) valuation SIMULATION
- Stock adjustment value impact
- Purchase costs + cost history from PO/GRN
- Write-offs (link damaged/quarantine/discrepancy values)
- Inventory aging valued buckets
- Financial summaries: inventory asset value, COGS simulation, write-off totals, AP/AR lite from PO/SO invoices
- Invoice records + payment tracking simulation (supplier invoices from I5; customer invoices from I6)
- Method toggle FIFO ↔ WAC with recomputed totals from live state
- Enterprise DataTable for valuation lines, invoices, write-offs (search/filter/sort/pagination/export)

────────────────────────────────────────
UI
────────────────────────────────────────
Routes: /app/barcode, /app/finance (valuation, summaries, invoices tabs)
- Scanner workstation layout: manual entry prominent; camera optional
- Finance: KPI cards from live computed selectors; method switcher; charts optional (Recharts)
- Export valuation snapshot CSV/XLSX
- Empty/loading/error; ConfirmDialog for write-off posts if actionable

────────────────────────────────────────
CROSS-CUTTING
────────────────────────────────────────
- RBAC: Finance Manager primary on valuation; Warehouse/Inventory on barcode ops; Auditor View/Export
- Audit: write-offs, valuation method preference change, payment status changes
- Notifications: optional large write-off alerts
- Domain: valuationService.fifo / weightedAverage (simulation); barcodeService.lookup / resolveScan
- All figures from Zustand — no hardcoded finance KPIs

EXIT CRITERIA
- Scan simulations work with manual entry; camera optional with graceful fallback
- Scans resolve real products/stock/locations and drive forms
- FIFO and WAC simulations compute from receipts/cost state; method switch updates totals
- Finance summaries + aging + write-offs + invoice payment tracking visible
- Enterprise DataTable on finance list views
- npm run build passes for this phase’s routes

Update DEVELOPMENT_STATUS.md: mark I9 complete; next = I10 Executive Dashboard.
```
