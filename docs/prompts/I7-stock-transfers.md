# PHASE I7 — Stock Transfers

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

PHASE I7 — MODULE: STOCK TRANSFER MANAGEMENT

Prerequisites: I1–I6 complete (multi-warehouse inventory with inTransit fields).
Read DEVELOPMENT_STATUS.md and docs/04 (Transfers), 07 transfer workflow, 14 before coding.
CRITICAL: transfers must NEVER duplicate stock.

────────────────────────────────────────
FEATURES (cover ALL)
────────────────────────────────────────
- Create transfer request: source warehouse, destination warehouse, line items (product, qty, optional from/to location)
- Transfer requests list + detail
- Approval workflow (RBAC Approve)
- Dispatch from source
- In-transit status tracking
- Receive stock: full + partial
- Transfer discrepancy (qty mismatch / damage in transit)
- Cancel transfer (policy-gated pre-Received)
- Transfer history + status timeline
- Optional reject-back from approval step

STATUS FLOW (exact)
Requested → Approved → Dispatched → In Transit → Partially Received → Received
Also: Discrepancy; Cancelled
(Reject from Requested/approval returns or marks Cancelled per docs)

────────────────────────────────────────
CRITICAL STOCK RULES (must implement exactly)
────────────────────────────────────────
1. On dispatch / enter In Transit:
   - Decrease source onHand (and available accordingly)
   - Increase inTransit for the movement (source or transit bucket — pick ONE consistent model and document it)
   - Do NOT increase destination onHand yet
2. On receive (partial or full):
   - Decrease inTransit by received qty
   - Increase destination onHand by received qty
3. NEVER duplicate stock: total units across source + inTransit + destination must reconcile
4. Partial receiving supported; outstanding qty remains in transit until received or discrepancy closed
5. Discrepancy: missing/damaged qty leaves transit and posts to damaged/write-off per chosen rule — with audit
6. Cancel before dispatch: no stock move; cancel after dispatch only with explicit reverse/receive rules (prefer block cancel after Dispatched unless reverse implemented)
7. Cannot transfer more than available at source
8. RBAC for approve / dispatch / receive
9. Every transition: ledger + audit + notifications

────────────────────────────────────────
UI
────────────────────────────────────────
Routes: /app/transfers, /app/transfers/new, /app/transfers/:id
- Enterprise DataTable: search, filters (status/source/destination/date), sort, pagination,
  column visibility, row selection, bulk export, status badges, row actions
- Create wizard/modal (multi-step: headers → lines → review)
- Detail: timeline, lines with outstanding/received, Approve / Dispatch / Receive / Discrepancy / Cancel actions
- Receive dialog (per-line qty + destination location/bin)
- Discrepancy form (expected vs actual, reason)
- ConfirmDialogs for destructive/irreversible steps
- Zod + React Hook Form

────────────────────────────────────────
CROSS-CUTTING
────────────────────────────────────────
- RBAC: Warehouse Manager, Inventory Manager, Operations, Super Admin; Staff may dispatch/receive per matrix
- Audit all status transitions
- Notifications: transfer requested, approved, dispatched, in transit, received, discrepancy
- Domain: transferService.request / approve / reject / dispatch / receive / partialReceive / discrepancy / cancel
- Show before/after balances in UI for demo clarity (portfolio quality)

EXIT CRITERIA
- Full status flow including Partial / Received / Discrepancy / Cancelled
- E2E transfer across two seeded warehouses: balances correct before and after; no duplicated stock
- Partial receive leaves remainder in transit correctly
- Enterprise DataTable meets global list UX standard
- npm run build passes for this phase’s routes

Update DEVELOPMENT_STATUS.md: mark I7 complete; next = I8 Batch, Serial & Returns.
```
