# PHASE J — Cross-Module Domain Services & Consistency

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

---

PHASE J — CROSS-MODULE DOMAIN SERVICES + CONSISTENCY

Goal: Harden transactional business logic so all modules share one source of truth. UI must never perform direct multi-store stock/order mutations.

Read first: DEVELOPMENT_STATUS.md, docs/07, docs/08, docs/09, docs/14, docs/16, docs/17.

IMPLEMENT / COMPLETE DOMAIN SERVICES (lib/services)
1. procurementService.receiveGRN / partialReceive
   - Increase warehouse stock correctly
   - Support partial receiving and discrepancy handling
   - Block uncontrolled over-receive
   - Ledger + audit + notifications
2. salesService.confirm / reserve / pick / pack / ship / deliver / cancel
   - Reserve against available only
   - Ship deducts on-hand and clears reservation appropriately
   - Never oversell available stock
   - Ledger + audit + notifications
3. transferService.approve / dispatch / receive / cancel / discrepancy
   - Dispatch: source on-hand → in-transit (do NOT add destination yet)
   - Receive: in-transit → destination
   - NEVER duplicate stock
   - Partial receive supported
   - Ledger + audit + notifications
4. inventoryService.adjust / reserve / release / cycleCount
   - Enforce available formula and non-negative available from normal flows
   - Adjustments write ledger + audit
5. returnsService.inspect / disposition
   - Restock / Damaged / Quarantine dispositions update stock correctly
   - Ledger + audit + notifications
6. notificationService.emitFromEvent
7. auditService.record (append-only)
8. valuationService.fifo / weightedAverage (frontend simulation only; honest UI labels)

INVARIANTS TO ENFORCE + TEST (Vitest)
- available = onHand - reserved - damaged - quarantined always holds
- no negative available from normal flows
- transfer never duplicates stock
- SO cannot reserve more than available
- PO/GRN cannot uncontrolled over-receive
- status transitions only allow valid next states
- permissions checked in services for sensitive actions
- every critical mutation writes audit (+ notifications when applicable)

UI CHECK
- Grep/replace any remaining direct multi-store mutations in components with service calls
- Module UIs call services only; stores update through services

OUT OF SCOPE THIS PHASE
New report UIs, motion polish pass, portfolio README polish (Phases K–N).

EXIT CRITERIA
- Domain services cover GRN, SO reserve/ship, transfer, adjust, returns
- Vitest suite passes for critical invariants listed above
- No UI handlers directly mutating multiple stock-related stores
- Manual E2E paths (PO receive, SO ship, transfer receive, return disposition) remain consistent after refresh
- TypeScript/build clean for changed code
- Update DEVELOPMENT_STATUS.md → Phase J complete; next = Phase K
```
