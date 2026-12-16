# PHASE I5 — Suppliers & Procurement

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

PHASE I5 — MODULES: SUPPLIERS + PROCUREMENT / PURCHASING

Prerequisites: I1–I4 complete (products, warehouses, inventory services).
Read DEVELOPMENT_STATUS.md and docs/04 (Suppliers, Procurement), 07 PO workflow, 14 before coding.
All receiving must go through procurement/inventory domain services.

────────────────────────────────────────
1) SUPPLIERS
────────────────────────────────────────
- Supplier CRUD + detail page
- Contacts, billing/shipping addresses (Indian format)
- Tax info: GSTIN, PAN; payment terms; credit limits (INR)
- Documents metadata (demo file name/type only)
- Product associations (which SKUs this supplier provides)
- Purchase history (linked POs)
- Scorecards / performance analytics (on-time %, quality rejects, spend INR) from live PO/GRN data
- Enterprise DataTable: search, filters (status/city), sort, pagination, column visibility,
  row selection, bulk activate/deactivate, export, row actions

────────────────────────────────────────
2) PROCUREMENT
────────────────────────────────────────
- Purchase requisitions (optional lightweight: create → convert to PO)
- Purchase orders with line items (product, qty, unit cost, GST, warehouse)
- PO revisions / edit while Draft
- PO approval workflow with RBAC Approve
- Goods Receipt Notes (GRN): partial receiving + complete receiving
- Purchase returns entry points (full returns UI in I8; link/stub action OK if disposition lands in I8)
- Supplier invoices + payment status simulation
- Procurement analytics widgets (open PO value, receipts this period, top suppliers)

PO STATUS WORKFLOW (exact)
Draft → Submitted → Approved → Ordered → Partially Received → Received → Closed
Also: Rejected (from Submitted), Cancelled (policy-gated any pre-Received)

RECEIVING / GRN RULES
- Receiving increases warehouse stock via domain service (onHand ↑, ledger append)
- Partial receive allowed; outstanding qty tracked per line
- Complete receive when all lines fulfilled → Received → then Closed
- Reject / cancel paths with ConfirmDialog + reason
- Discrepancy handling (short/over/damage notes on GRN)
- Cannot receive more than outstanding unless Settings controlled over-receive rule is enabled — document + enforce
- Every receive: inventory update + ledger + audit + notifications (to requester / procurement roles)

────────────────────────────────────────
UI
────────────────────────────────────────
Routes: /app/suppliers, /app/suppliers/:id, /app/procurement (POs), /app/procurement/:id,
  GRN create/receive screens or drawers, requisitions if implemented
- Enterprise DataTable on suppliers AND PO lists (status badges, filters by status/supplier/date)
- PO detail: timeline of status, line items table, approval actions, Receive / Reject / Cancel
- GRN form: select PO lines, qty received, location/bin, batch/serial if product flags set
- ConfirmDialogs for approve/reject/cancel/receive
- Zod + React Hook Form; INR/GST line calculations (en-IN)

────────────────────────────────────────
CROSS-CUTTING
────────────────────────────────────────
- RBAC: Procurement Manager, Super Admin approve; Warehouse roles may receive; Auditor View/Export
- Audit: supplier CUD, PO submit/approve/reject/order/receive/cancel, GRN posts
- Notifications: pending approval, PO approved/rejected, GRN received, discrepancy
- Domain: procurementService.submit / approve / reject / order / receiveGRN / partialReceive / cancel

EXIT CRITERIA
- Supplier CRUD + scorecards work from live data
- Full PO workflow including Rejected/Cancelled paths
- Approve + partial/complete GRN increases inventory correctly and persists after refresh
- Over-receive blocked unless policy allows
- Enterprise DataTable on all list modules
- npm run build passes for this phase’s routes

Update DEVELOPMENT_STATUS.md: mark I5 complete; next = I6 Customers & Sales.
```
