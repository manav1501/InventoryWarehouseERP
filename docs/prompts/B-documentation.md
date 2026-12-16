# PHASE B — Documentation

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

PHASE B — CREATE COMPLETE PROJECT DOCUMENTATION

Goal: Produce implementation-ready documentation in /docs BEFORE any application coding. If docs already exist and are complete, verify coverage, fill gaps, and mark Phase B complete — do not rewrite from scratch unless contradictory or incomplete.

CREATE / ENSURE THESE FILES EXIST AND ARE IMPLEMENTATION-READY

Core product docs (20):
01-project-overview.md
02-product-requirements-document.md
03-functional-requirements.md
04-modules-and-feature-breakdown.md
05-user-roles-and-permissions.md
06-information-architecture.md
07-user-flows-and-workflows.md
08-database-and-data-model.md
09-zustand-state-management.md
10-ui-ux-design-system.md
11-page-and-component-inventory.md
12-authentication-and-security.md
13-reporting-and-analytics.md
14-validation-and-business-rules.md
15-demo-data-and-seed-strategy.md
16-technical-architecture.md
17-testing-and-quality-assurance.md
18-development-roadmap.md
19-acceptance-criteria.md
20-future-enhancements.md

Index / plan / prompts / status:
- docs/00-documentation-index.md
- docs/21-implementation-plan.md
- docs/22-master-implementation-prompt.md
- docs/23-phase-wise-prompts-full.md (optional master prompt pack)
- docs/prompts/ (self-contained copy-paste phase prompts: 00-GLOBAL-RULES + A–H and later)
- DEVELOPMENT_STATUS.md (repo root)

DOCUMENTATION QUALITY BAR
For every module covered in docs (Products, Inventory, Warehouses, Transfers, Procurement, Suppliers, Sales, Customers, Returns, Barcode/QR, Batch/Serial, Finance, Reports, Notifications, Users, Audit, Settings, Dashboard), include where relevant:
- Purpose
- Features
- Screens / routes
- Roles & permissions
- Fields
- CRUD operations
- Business rules
- Validations
- Search / Filter / Sort / Pagination
- Bulk actions
- Relationships / FKs
- Status workflows
- Notifications
- Analytics hooks
- Empty / Error / Loading states
- Confirmations
- Audit requirements
- Dependencies on other modules

MUST COVER CROSS-CUTTING TOPICS
- Frontend-only architecture: Zustand + persist as system of record
- Domain services layer: UI → services → stores
- Stock formula: available = onHand - reserved - damaged - quarantined
- Transfer in-transit (never duplicate stock)
- 9 roles, 7 verbs (view, create, edit, delete, approve, export, manage_settings)
- Demo auth: Demo@123 / OTP 123456; no plaintext password persistence
- INR / GST / Indian addresses, phones, date formats
- Brand tokens: Deep Navy/Indigo, Electric Blue, Emerald, Amber, Rose, Slate/off-white
- Seed minimums (150+ products, etc.) and resetDemoData()
- CareSuite-class landing quality expectations (illustrative honesty — no fake verified testimonials)
- Phase roadmap A→M with exit criteria

STRICTLY OUT OF SCOPE
- Do NOT scaffold the Vite app
- Do NOT install npm packages
- Do NOT implement UI modules

EXIT CRITERIA
- All 20 core docs + index + implementation plan + master prompt + DEVELOPMENT_STATUS.md exist
- Docs are consistent (roles, stock rules, seed counts, stack)
- DEVELOPMENT_STATUS.md: Phase B = complete; next = Phase C
- Chat summary lists every doc file created/updated

AFTER PHASE
List files delivered and instruct to open a NEW chat and paste docs/prompts/C-scaffold-dependencies.md
```
