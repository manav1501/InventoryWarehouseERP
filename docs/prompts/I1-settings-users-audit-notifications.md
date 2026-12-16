# PHASE I1 — Settings, Users, Audit & Notifications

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

PHASE I1 — MODULES: SETTINGS + USERS & TEAMS + AUDIT LOGS + NOTIFICATIONS

Prerequisites: Phases C–H complete (scaffold, design system, landing, auth, stores/seed, app shell + RBAC).
Read DEVELOPMENT_STATUS.md and docs/04, 05, 09, 11, 12, 14, 15 before coding.
Implement fully working frontend modules (not placeholders).

────────────────────────────────────────
1) SETTINGS
────────────────────────────────────────
- Company profile: name, legal name, address, phone, email, website, GSTIN, PAN
- Logo upload (local/object URL or base64 demo) with preview
- Currency: INR default (read-only or locked for demo); timezone; date format; number format (en-IN)
- Units of measurement defaults
- Tax / GST settings: default GST rates, HSN/SAC helpers, tax inclusive/exclusive preference
- Warehouse defaults (default warehouse id)
- Inventory settings: allow negative stock policy, adjustment confirmation threshold, reorder alert toggle
- Notification preferences (global defaults + per-type toggles)
- Theme settings / user preferences (light/dark/system, density if modeled)
- Demo data reset with ConfirmDialog (reseed all Zustand stores from seed package)
- Data export / import of app state as JSON (validate schema carefully on import; reject corrupt payloads)
- All changes persist via settingsStore; write audit entries for important settings changes

────────────────────────────────────────
2) USERS & TEAMS
────────────────────────────────────────
- User CRUD (demo-safe; never persist real plaintext passwords)
- Profile fields: name, email, phone, avatar (demo), department, warehouse assignment
- Role assignment using the 9 roles (Super Admin, Warehouse Manager, Inventory Manager, Procurement Manager, Sales Manager, Finance Manager, Operations Manager, Auditor, Warehouse Staff)
- Activate / deactivate users
- Last activity display
- Password reset simulation (toast + audit; demo password remains Demo@123)
- Session management simulation (list active demo sessions; force-logout simulation)
- Respect RBAC: only privileged roles (Super Admin / Manage Settings) manage users
- Enterprise DataTable on user list with search, filters (role/status), sort, pagination, column visibility, row selection, bulk activate/deactivate, export

────────────────────────────────────────
3) AUDIT LOGS
────────────────────────────────────────
- Append-only via application actions (no edit/delete of audit rows in UI)
- Capture at minimum: login/logout, product CUD, stock adjustments, transfers, PO approvals, SO changes, permission/role changes, settings changes, user activate/deactivate, demo reset, import/export
- Fields: id, userId, userName, action, module, entityType, entityId, timestamp, previousValues, newValues, description, ip/simulated device optional
- UI: Enterprise DataTable — search, filter by module/action/user/date range, sort, pagination, column visibility, export (CSV/XLSX)
- Detail drawer for before/after JSON diff
- Auditor and Super Admin primary access; others per docs/05

────────────────────────────────────────
4) NOTIFICATIONS & ALERTS
────────────────────────────────────────
Types: low stock, out of stock, expiry soon, pending approvals, PO/SO/transfer alerts, receiving discrepancies, system
Features:
- List with read / unread state
- Mark one read; mark all read
- Filters (type, read status, date)
- History / archive view if modeled
- Per-user notification preferences (which types to receive)
- Generate from real events where possible; seed an initial list
- Bell in shell already wired — ensure this module powers it from notificationsStore
- Click notification → deep-link to relevant entity route
- Enterprise DataTable (or polished list + filters) with empty/loading/error states

────────────────────────────────────────
TABLE UX STANDARD (all list pages in this phase)
────────────────────────────────────────
Global search, sorting, pagination, page size, column visibility, row selection,
bulk actions where relevant, status badges, row actions menu, detail drawer,
create/edit modal or drawer, delete/deactivate confirmation, empty/loading/error, export

────────────────────────────────────────
CROSS-CUTTING
────────────────────────────────────────
- RBAC on every mutation and sensitive view
- Audit append on settings change, user CUD, preference changes, demo reset, import/export
- Notifications emitted for user activation changes and system events where relevant
- Toast feedback via Sonner for success/error
- Zod + React Hook Form for all forms
- Persist via Zustand persist middleware

EXIT CRITERIA
- Settings persist across refresh; demo reset reseeds data after confirm
- Users CRUD + role assignment works; unauthorized roles cannot manage users
- Audit is append-only; filters/export work; no edit/delete controls
- Notifications read/unread/preferences work; bell reflects live store
- All four modules fully interactive, typed, and persisted
- npm run build passes with zero TypeScript errors for this phase’s routes

Update DEVELOPMENT_STATUS.md: mark I1 complete; note next = I2 Products & SKU; list any residual gaps.
```
