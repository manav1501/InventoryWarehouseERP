# PHASE K — Reports Center, Exports & Analytics Polish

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

PHASE K — REPORTS CENTER + EXPORTS + ANALYTICS POLISH

Goal: Deliver the full reports catalog with real Zustand-derived data and working CSV / XLSX / PDF exports.

Read first: DEVELOPMENT_STATUS.md, docs/13-reporting-and-analytics.md, docs/05, docs/09, docs/11.

ARCHITECTURE
UI Report Runner (/app/reports/:reportKey)
  → reportService.build(reportKey, filters) reading Zustand selectors
  → ExportMenu → exportService (CSV / XLSX / PDF / print)
Reports are read-only for stock; exports may append REPORT_EXPORT audit entries.

REPORTS (ALL from real Zustand state — implement every one)
1. Inventory summary
2. Inventory valuation
3. Stock movement
4. Low-stock
5. Out-of-stock
6. Inventory aging
7. Warehouse performance
8. Warehouse utilization
9. Purchase report
10. Supplier performance
11. Sales report
12. Customer report
13. Stock adjustment report
14. Transfer report
15. Batch expiry report
16. Serial number report
17. Returns report
18. Order fulfillment report
19. Audit report

EACH REPORT MUST SUPPORT
- Date / warehouse / category / status filters (as applicable per docs/13)
- Search, sorting, pagination (Enterprise DataTable where appropriate)
- Chart visualization where useful (Recharts)
- CSV export
- Excel export (xlsx)
- PDF export (jsPDF)
- Printable layout
- RBAC: reports:view to open; reports:export to download (PermissionGate)
- INR formatting; footer honesty label for demo-derived charts where relevant

ALSO POLISH
- Dashboard charts consistency with reports
- Notification center filters/preferences
- Export action buttons on major module tables (reuse exportService)
- Routes: /app/reports catalog, /app/reports/:reportKey runner, optional /app/reports/exports history

OUT OF SCOPE THIS PHASE
Framer Motion / a11y deep pass (Phase L), full acceptance QA (Phase M).

EXIT CRITERIA
- All 19 reports listed above exist and build from Zustand
- CSV, XLSX, and PDF downloads contain real filtered rows
- Charts respect filters
- RBAC gates view/export correctly
- TypeScript/build clean
- Update DEVELOPMENT_STATUS.md → Phase K complete; next = Phase L
```
