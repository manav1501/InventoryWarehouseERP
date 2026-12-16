# PHASE I4 — Inventory Management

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

PHASE I4 — MODULE: INVENTORY MANAGEMENT

Prerequisites: I1–I3 complete (products + warehouses/locations + settings policies).
Read DEVELOPMENT_STATUS.md and docs/04 (Inventory), 07, 08, 09, 14 before coding.
All stock mutations go through inventory domain services — never ad-hoc UI math.

────────────────────────────────────────
FEATURES (cover ALL)
────────────────────────────────────────
- Stock overview with KPI cards (total on-hand value, available units, low stock count, damaged, quarantine, in-transit)
- Stock by warehouse / location breakdown
- Position quantities: onHand, reserved, damaged, quarantined, inTransit, safetyStock (if modeled)
- Computed available using EXACT formula:
    available = onHand - reserved - damaged - quarantined
- Reorder / low stock / out of stock filtered views (onHand ≤ product.reorderLevel; available ≤ 0)
- Stock adjustments (± qty) with reason codes + confirmation
  Reason codes: CycleCount, Damage, Found, Shrinkage, Correction, Other
- Cycle counting / physical stock count workflow (count sheet → variance → post adjustment)
- Stock reconciliation view (system vs counted; discrepancy report)
- Stock reservation + release APIs at service level (used later by sales; expose UI affordances if useful)
- Inventory valuation entry points (link/open valuation screens; full FIFO/WAC in I9)
- Inventory aging view (age buckets by last movement / receipt date)
- Batch / serial / expiry visibility on positions where product flags enabled (read-only hooks for I8)
- Stock ledger + movement history (immutable append of movements)
- Discrepancy reporting from cycle count / reconciliation

────────────────────────────────────────
POSITION & ADJUSTMENT FIELDS
────────────────────────────────────────
Position: id, productId, warehouseId, locationId?, onHand, reserved, damaged, quarantined, inTransit, updatedAt
Adjustment: qtyDelta, reasonCode, notes, batchId?, serialIds?, warehouseId, productId
Ledger movement: id, type, productId, warehouseId, qty, balancesAfter, refType, refId, userId, timestamp, notes

────────────────────────────────────────
BUSINESS RULES
────────────────────────────────────────
- available = onHand - reserved - damaged - quarantined (≥ 0 enforced in UI and service)
- Prevent negative onHand unless Settings allowNegativeStock is true
- qtyDelta ≠ 0; reason required; warehouse + SKU required
- When trackSerial: serial count must match |qty|
- Damage adjustments increase damaged (and typically decrease available/onHand per service rules) — be consistent and document in code comments
- Low-stock notification when crossing reorder threshold
- Adjustments write: position update + ledger + audit + toast; notifications when thresholds crossed
- All values from Zustand — never hardcoded fake numbers

────────────────────────────────────────
UI
────────────────────────────────────────
Routes: /app/inventory, /app/inventory/:id, /app/inventory/adjust (or modal), cycle-count / reconcile routes or tabs
- KPI strip + warehouse/category filters
- Enterprise DataTable: search SKU/name, filter warehouse/location/lowStock/status buckets,
  sort onHand/available, pagination, column visibility, row selection, bulk export,
  status badges (Low / Out / OK), row actions, detail drawer with ledger
- Adjustment modal with Zod validation + ConfirmDialog for large absolute deltas (Settings threshold)
- Cycle count wizard / sheets; reconciliation discrepancy table
- Empty/loading/error states

────────────────────────────────────────
CROSS-CUTTING
────────────────────────────────────────
- RBAC: Inventory Manager, Warehouse Manager, Operations, Super Admin primary; Export for permitted roles
- Audit every adjustment, cycle-count post, reconciliation close
- Notifications: low stock, out of stock, large adjustment
- Domain service: inventoryService.adjust / reserve / release / cycleCount

EXIT CRITERIA
- Formula available = onHand - reserved - damaged - quarantined is enforced everywhere
- Adjustments persist, update ledger, and change available after refresh
- Cycle count / reconciliation / aging / ledger views work from live state
- Inventory numbers consistent; no hardcoded KPIs
- Enterprise DataTable meets global list UX standard
- npm run build passes for this phase’s routes

Update DEVELOPMENT_STATUS.md: mark I4 complete; next = I5 Suppliers & Procurement.
```
