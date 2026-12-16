# PHASE I3 — Warehouses & Locations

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

PHASE I3 — MODULE: WAREHOUSE MANAGEMENT + LOCATION HIERARCHY

Prerequisites: I1–I2 complete.
Read DEVELOPMENT_STATUS.md and docs/04 (Warehouse), 08, 09, 11, 14 before coding.
Implement multi-warehouse master + full location topology for putaway, picking, and transfers.

────────────────────────────────────────
FEATURES (cover ALL)
────────────────────────────────────────
WAREHOUSES
- Multi-warehouse directory: create / edit / deactivate / details
- Fields: code, name, type (Main/Regional/Cold/etc.), address (Indian format), phone, GSTIN optional
- Status: Active / Inactive
- Default warehouse flag (only one; sync with Settings default)
- Warehouse manager assignment (link to Users)
- Capacity (units or volume) + utilization % derived from inventory vs capacity — NEVER hardcoded vanity numbers
- Stock summary per warehouse (from inventory store when present; empty-safe)
- Warehouse activity / performance widgets on detail (movements count, utilization, open transfers)

LOCATION HIERARCHY (nested)
Zones → Aisles → Racks → Shelves → Bins
- Full CRUD for hierarchy nodes under a warehouse
- Location code (unique per warehouse), label, capacity, status
- Location stock view (positions linked to locationId)
- Optional within-warehouse location move / putaway simulation if modeled
- Tree / nested manager UI + breadcrumb path (Zone / Aisle / Rack / Shelf / Bin)

VISUAL LAYOUT
- Schematic / interactive visual warehouse layout representation suitable for portfolio
  (e.g., zone grid with utilization coloring; click zone → drill into locations)
- Not a placeholder image; driven by real warehouse/location data from Zustand

SEED / DATA
- Seeded 5+ warehouses, 10+ zones, 30+ locations (bins)
- Utilization computed: usedCapacity / capacity from live inventory linkage

────────────────────────────────────────
UI
────────────────────────────────────────
Routes: /app/warehouses, /app/warehouses/new, /app/warehouses/:id, edit as needed
- Enterprise DataTable on warehouse list: search, filters (status/type), sort, pagination,
  column visibility, row selection, bulk activate/deactivate, export, utilization badges, row actions
- Detail: tabs for Overview | Locations | Layout | Stock | Activity
- Location tree manager with create/edit/delete confirmations
- Zod + React Hook Form for warehouse and location forms
- Empty/loading/error states; ConfirmDialog for deactivate/delete

────────────────────────────────────────
CROSS-CUTTING
────────────────────────────────────────
- RBAC per docs/05 (Warehouse Manager, Inventory Manager, Super Admin primary)
- Audit on warehouse/location create/update/deactivate
- Notifications optional for capacity threshold exceeded
- Warehouses and locations must be selectable across inventory, transfers, receiving, and picking flows

EXIT CRITERIA
- Multi-warehouse CRUD + manager assignment works and persists
- Full Zones→…→Bins hierarchy editable with capacity
- Utilization derived from data; visual layout reflects real structure
- Warehouses/locations available to other modules via shared store
- Enterprise DataTable meets global list UX standard
- npm run build passes for this phase’s routes

Update DEVELOPMENT_STATUS.md: mark I3 complete; next = I4 Inventory.
```
