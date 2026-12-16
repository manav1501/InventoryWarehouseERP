# PHASE I6 — Customers & Sales Order Fulfillment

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

PHASE I6 — MODULES: CUSTOMERS + SALES & ORDER FULFILLMENT

Prerequisites: I1–I5 complete (products, inventory reserve/release services, warehouses).
Read DEVELOPMENT_STATUS.md and docs/04 (Customers, Sales), 07 SO workflow, 14 before coding.
All reserve/ship/cancel stock changes via sales + inventory domain services.

────────────────────────────────────────
1) CUSTOMERS
────────────────────────────────────────
- Customer CRUD + detail page
- Contacts; billing + shipping addresses (Indian format)
- Categories / segments; credit limits (INR); payment terms
- Sales history (linked SOs); outstanding balance simulation
- Customer analytics (orders count, revenue INR, avg order value) from live SO data
- Enterprise DataTable: search, filters (category/status/city), sort, pagination,
  column visibility, row selection, bulk activate/deactivate, export, row actions

────────────────────────────────────────
2) SALES ORDERS
────────────────────────────────────────
- Create / edit orders + line items (product, qty, unit price, GST, warehouse)
- Order confirmation
- Stock reservation on Confirm → Reserved step
- Picking → Packing → Dispatch / Shipment
- Shipment tracking simulation (carrier, AWB, status events)
- Delivery confirmation
- Sales returns entry (full returns in I8; entry point / link required)
- Refund simulation
- Invoice generation (frontend PDF via jsPDF) + preview/download
- Order history / timeline on detail

SO STATUS WORKFLOW (exact)
Draft → Confirmed → Reserved → Picking → Packed → Shipped → Delivered → Closed
Also: Cancelled (policy-gated any pre-Shipped); returns flow after ship/deliver

STOCK RULES (critical)
- Reserve against AVAILABLE stock only (available = onHand - reserved - damaged - quarantined)
- Fail with clear error if insufficient available — NEVER oversell
- On reserve: reserved ↑ (available ↓); onHand unchanged
- On ship: onHand ↓ and reserved ↓ appropriately (clear reservation for shipped qty)
- Cancel before ship: release reservations
- All via domain services + ledger + audit + notifications

────────────────────────────────────────
UI
────────────────────────────────────────
Routes: /app/customers, /app/customers/:id, /app/sales, /app/sales/:id,
  pick/pack panels, invoice preview
- Enterprise DataTable on customers AND SO lists (status badges, filters by status/customer/date/warehouse)
- SO detail: status timeline, workflow action buttons gated by status AND role
- Pick list / pack list panels; shipment panel; invoice preview + PDF download
- ConfirmDialogs for confirm/reserve/ship/cancel/deliver
- Zod + React Hook Form; INR/GST totals (en-IN)

────────────────────────────────────────
CROSS-CUTTING
────────────────────────────────────────
- RBAC: Sales Manager, Operations, Super Admin primary; Warehouse Staff pick/pack/ship as matrix; Auditor View/Export
- Audit: customer CUD, SO create/confirm/reserve/pick/pack/ship/deliver/cancel, invoice generate
- Notifications: SO confirmed, reserved insufficient stock alerts, shipped, delivered, pending pick
- Domain: salesService.confirm / reserve / pick / pack / ship / deliver / cancel
- Reuse inventoryService.reserve / release

EXIT CRITERIA
- Customer CRUD + analytics from live SOs
- Full SO workflow Draft→…→Closed with Cancel path
- Create SO → reserve → pick → pack → ship → deliver updates stock correctly end-to-end
- Invoice PDF generates with GST/INR line items
- Insufficient available blocks reserve/ship
- Enterprise DataTable on all list modules
- npm run build passes for this phase’s routes

Update DEVELOPMENT_STATUS.md: mark I6 complete; next = I7 Stock Transfers.
```
