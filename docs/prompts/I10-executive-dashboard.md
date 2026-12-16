# PHASE I10 — Executive Dashboard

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

PHASE I10 — MODULE: EXECUTIVE DASHBOARD

Prerequisites: I1–I9 complete (all operational modules + finance simulations feeding stores).
Read DEVELOPMENT_STATUS.md and docs/04 (Dashboard), 13 reporting/analytics, 11 page inventory before coding.

CRITICAL RULE
Every KPI and chart value MUST come from LIVE Zustand selectors / derived aggregations.
NO hardcoded vanity numbers. If seed is empty, show EmptyState with “Reset demo data” CTA.

────────────────────────────────────────
KPI CARDS (all live)
────────────────────────────────────────
- Total inventory value (INR, en-IN) — from valuation/inventory × cost
- Total SKUs (active products count)
- Total warehouses (active)
- Total available stock (sum of available using formula)
- Low-stock items (onHand ≤ reorderLevel)
- Out-of-stock items (available ≤ 0 or onHand ≤ 0 per definition — be consistent)
- Pending POs (Submitted/Approved/Ordered/Partially Received counts or open value)
- Pending SOs (Confirmed→Packed open pipeline)
- Inventory turnover (simulation from movements / average inventory — label as demo metric if needed)
- Order fulfillment rate (% SOs Delivered/Closed in range)
- Stock accuracy (from cycle count / reconciliation variance if available; else honest “n/a until counts posted”)
- Warehouse utilization (from capacity vs stock — I3)

Each card: label, value, unit, optional deltaPct vs prior period, href to filtered module list

────────────────────────────────────────
CHARTS (Recharts — all live)
────────────────────────────────────────
- Inventory value trends (time series from ledger/valuation snapshots or seeded movement history)
- Stock movement trends (in/out)
- Sales vs purchases (SO vs PO values in range)
- Warehouse utilization (bar)
- Inventory by category (pie/donut)
- Top-selling products (from SO lines)
- Low-stock overview
- PO status breakdown
- SO status breakdown

Chart colors: Electric Blue / Emerald / Amber / brand tokens; dark-mode safe

────────────────────────────────────────
FEATURES
────────────────────────────────────────
- Filters: date range, custom date range, warehouse, category
- Quick actions (role-aware): Create PO, Create SO, Adjust stock, Create transfer, Scan barcode, Open approvals
- Recent activities feed (from audit store)
- Notifications / alerts panel (unread from notificationsStore — low stock, expiry, pending approvals, discrepancies)
- Attention lists: pending approvals, discrepancies, expiry-soon (paginate 5–10 rows; Enterprise table or compact list)
- Operational summaries / role-weighted widget visibility if matrix suggests (Auditor read-only, Staff limited)
- Motion: elegant card/chart entrances via Framer Motion; respect prefers-reduced-motion
- Optional export KPI snapshot (Export permission)

────────────────────────────────────────
UI
────────────────────────────────────────
Route: /app/dashboard (default post-login landing for permitted roles)
- Dense enterprise command center — not a marketing page
- Responsive: stacked KPIs on mobile; chart grid on desktop
- Empty/error/loading skeletons
- Deep links from cards/alerts to real filtered module routes

────────────────────────────────────────
CROSS-CUTTING
────────────────────────────────────────
- RBAC: Dashboard View for authenticated roles; hide finance-sensitive widgets from roles without permission
- Dashboard views themselves typically not audited; underlying data already audited
- Selectors must recompute when filters change AND when navigating back after PO/SO/transfer/adjustment

EXIT CRITERIA
- All listed KPIs and charts render from LIVE Zustand — zero hardcoded KPI values
- Filters (date/warehouse/category) recompute widgets
- Quick actions navigate to real flows; alerts deep-link correctly
- Completing a PO receive / SO ship / transfer / adjustment changes dashboard numbers after navigation/refresh
- Reduced-motion safe animations
- npm run build passes

Update DEVELOPMENT_STATUS.md:
- Mark I10 complete
- Mark Phase I overall complete if I1–I10 all done
- Set next phase = J (Cross-module business logic hardening) or as roadmap dictates
- Summarize module completion matrix for dashboard dependencies
```
