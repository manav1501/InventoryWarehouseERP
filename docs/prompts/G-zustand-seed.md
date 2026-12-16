# PHASE G — Zustand Stores & Seed Data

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

PHASE G — ZUSTAND DATA ARCHITECTURE + DEMO SEED

BEFORE CODING
1. Read DEVELOPMENT_STATUS.md
2. Read docs/08-database-and-data-model.md
3. Read docs/09-zustand-state-management.md
4. Read docs/15-demo-data-and-seed-strategy.md
5. Read docs/14-validation-and-business-rules.md (stock invariants)
6. Keep Phase F authStore compatible; extend as needed without breaking login

GOAL
Implement the full client-side data layer and rich deterministic Indian demo data so later modules read real Zustand state (no hardcoded vanity KPIs).

TYPES + ZOD SCHEMAS
Create TypeScript interfaces and Zod schemas for all major entities from docs/08, including at minimum:
User, Role, Permission maps,
Product, Category, Brand, UOM, Variant,
Warehouse, Zone, Location,
InventoryBalance, StockReservation, StockLedgerEntry, StockAdjustment,
Transfer, TransferLine,
Supplier, PurchaseRequisition, PurchaseOrder, POLine, GoodsReceipt (GRN), SupplierInvoice,
Customer, SalesOrder, SOLine, Shipment,
Return,
Batch, SerialNumber,
Notification, AuditLog,
Settings / CompanyProfile, TaxConfig,
Invoice, PaymentRecord,
Sequences / document number counters

Every entity: id, createdAt, updatedAt, and status where applicable.
Money fields: INR minor or decimal consistently; document choice.
Stock balance fields must support: onHand, reserved, damaged, quarantined, inTransit (as modeled), safetyStock/reorder fields on product.

STORES (Zustand + persist) — implement ALL
authStore          — session only; no passwords/OTP persisted (align with Phase F)
userStore          — users, roles, permissions
productStore       — products, categories, brands, uoms, variants
inventoryStore     — balances, reservations, ledger, adjustments
warehouseStore     — warehouses
locationStore      — zones + locations (or fold zones into warehouseStore if docs prefer — stay consistent)
supplierStore      — suppliers
procurementStore   — PRs, POs, PO lines, GRNs
salesStore         — sales orders, lines, shipments
customerStore      — customers
transferStore      — transfers + lines
batchStore         — batches
serialStore        — serial numbers
returnsStore       — returns
financeStore       — invoices, payments, valuation snapshots / tax configs as needed
notificationStore  — notifications
auditStore         — append-only audit logs
settingsStore      — company profile, preferences, sequences, feature flags

Each domain store should include:
- CRUD / upsert / soft-delete where relevant
- replaceAll(seed) for hydration/reset
- search/filter helpers or clear selectors
- bulk update/delete helpers where lists will need them
- Persist with name prefix stockflow:… and partialize (omit ephemeral UI flags, passwords, OTP)
- version + migrate stubs
- hasHydrated handling

PERSIST SAFETY
- NEVER persist plaintext passwords or OTP codes
- Redact password fields in partialize / exports
- Cap audit + notifications if needed (e.g. last 5k audits)

DOMAIN SERVICE STUBS (implement helpers now; full workflows continue in later phases)
- lib/utils/stock.ts → calculateAvailable(balance) = onHand - reserved - damaged - quarantined
- assertTransition(entityType, from, to) using allowed maps from docs
- id generators (stable, no duplicate IDs)
- demoService.resetDemoData() orchestration entry point
- Keep UI → services → stores rule even for stubs

SEED DATA (deterministic — docs/15) — MEET OR EXCEED MINIMUMS

| Entity                         | Minimum   |
|--------------------------------|-----------|
| Demo users (9 roles)           | 9         |
| Roles / permission matrix      | 9 roles   |
| Products                       | 150+      |
| Categories                     | 15+       |
| Brands                         | 8+        |
| UOMs                           | 6+        |
| Suppliers                      | 20+       |
| Customers                      | 30+       |
| Warehouses                     | 5+        |
| Zones                          | 10+       |
| Locations                      | 30+       |
| Inventory balance records      | 100+      |
| Stock ledger entries           | 200+      |
| Purchase requisitions          | 10+       |
| Purchase orders (mixed status) | 30+       |
| GRNs                           | 20+       |
| Sales orders (mixed status)    | 40+       |
| Shipments                      | 20+       |
| Stock transfers                | 20+       |
| Stock adjustments              | 20+       |
| Batches                        | 30+       |
| Serial numbers                 | 50+       |
| Returns                        | 15+       |
| Notifications                  | 20+       |
| Audit activities               | 50+       |
| Invoices / payments            | 15+       |

SEED IMPLEMENTATION RULES
- Deterministic PRNG (fixed SEED_CONSTANT) — no Math.random() in builders
- Prefer stable IDs (usr_admin, wh_mum_01, prd_0001, PO-2026-00001, …)
- Indian business context: INR, GST/HSN-style fields, Indian addresses/phones, GSTIN-format illustrative company profile
- Warehouses e.g. Mumbai Central DC, Pune Fulfillment, Bengaluru South, Delhi NCR Hub, Hyderabad Bonded, Chennai Spares
- All FKs valid
- Interconnected stories: PO → GRN → stock → transfer → SO → return for at least one walkthrough SKU
- Stock invariants hold after seed (available formula; no negative available; transfers not duplicating)
- validateSeed() asserts counts + FK integrity + stock math; fail loudly in dev/test if below minimums
- Provide resetDemoData() that restores seed and clears dirty persisted domain state (confirm UX can wait for Settings module — function must exist now)
- Hydrate stores on app boot if empty; respect existing persisted data unless reset

FOLDER SUGGESTION
src/seed/index.ts, rng.ts, constants.ts, ids.ts, users.ts,
catalog/*, parties/*, warehouses/*, inventory/*, procurement/*, sales/*, transfers/*,
traceability/*, returns/*, finance/*, system/*, validateSeed.ts

WIRE TO APP
- Ensure auth demo users align with seeded 9 users
- After hydration, a temporary /app overview can read non-empty product/warehouse counts (even if full dashboard is later)
- No dead “Reset demo” button unless it calls real resetDemoData()

OUT OF SCOPE
- Full module UIs (Phase I)
- Full transactional GRN/SO/Transfer services (Phase J) — stubs + seed integrity only
- Polished sidebar RBAC (Phase H) — but permission maps should exist in userStore for H to consume

EXIT CRITERIA
- App hydrates with rich data meeting all minimum counts
- Refresh persistence works for domain stores
- resetDemoData() restores deterministic seed
- calculateAvailable used consistently
- validateSeed passes
- npm run build clean; add a vitest smoke for seed counts if feasible
- DEVELOPMENT_STATUS.md: Phase G = complete; next = Phase H

AFTER PHASE
Stop. Instruct user to open a NEW chat and paste docs/prompts/H-app-shell-rbac.md
```
