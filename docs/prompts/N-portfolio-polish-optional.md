# PHASE N — Portfolio Polish (Optional)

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

PHASE N — FINAL PORTFOLIO POLISH (OPTIONAL)

Goal: Raise presentation quality for interviews, clients, and portfolio demos. Do not regress acceptance criteria from Phase M.

Read first: DEVELOPMENT_STATUS.md, docs/01, docs/10, docs/20.

TASKS
1. README (repo root)
   - Product name + tagline
   - Stack summary + architecture overview
   - How to run (install, dev, build, test)
   - Demo accounts table (all 9 roles, password Demo@123, OTP 123456)
   - Security disclosure (frontend-only; simulated auth)
   - Screenshots or screenshot placeholders with captions
2. Screenshots
   - Capture or prepare slots for: landing, login, dashboard, inventory, warehouse, PO/SO, reports, dark mode
3. Microcopy pass
   - Enterprise tone; clear empty states; honest simulation labels
   - Ensure illustrative landing logos/stats labeled as demo
4. Performance pass
   - Route-level code splitting for heavy modules/reports
   - Avoid unnecessary re-renders on large tables where easy wins exist
   - Keep bundle reasonable; no fake “optimizations” that break clarity
5. Visual QA
   - Light + dark mode consistency
   - Empty-state illustrations consistency
6. Demo walkthrough script
   - Short interview/demo script: login → dashboard → PO receive → SO ship → transfer → report export

CONSTRAINTS
- Do not weaken RBAC, stock invariants, or export honesty
- Do not add a real backend
- Prefer polish over new features

EXIT CRITERIA
- Root README is portfolio-ready
- Microcopy / empty states / demo labels feel intentional
- Perf improvements shipped without breaking flows
- Update DEVELOPMENT_STATUS.md → Phase N complete (optional polish done)
```
