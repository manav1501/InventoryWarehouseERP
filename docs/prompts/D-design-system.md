# PHASE D — Design System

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

PHASE D — DESIGN SYSTEM AND SHARED COMPONENTS

BEFORE CODING
1. Read DEVELOPMENT_STATUS.md
2. Read docs/10-ui-ux-design-system.md (primary)
3. Read docs/11-page-and-component-inventory.md
4. Confirm Phase C scaffold exists (package.json, src/, Tailwind, shadcn)

GOAL
Build the premium enterprise design system and reusable primitives used by all modules. No domain business logic yet.

BRAND
- Primary: Deep Navy/Indigo (#0B1F3A → #132A4A)
- Secondary: Electric Blue (#2F6BFF)
- Accent: Emerald (#0F9F6E)
- Warning: Amber (#D97706)
- Danger: Rose (#E11D48)
- Background: Neutral Slate / Off-white (#F5F7FA / #EEF1F6)
- Light + Dark mode tokens via CSS variables (see docs/10)
- Professional typography — do NOT use Inter / Roboto / Arial / system as the primary brand face; pick distinctive but readable enterprise faces (e.g. display + body pairing suitable for SaaS)
- Soft shadows, refined borders, subtle glass where appropriate
- Dense but readable enterprise spacing
- Avoid AI clichés: purple gradients, cream+terracotta editorial, broadsheet newspaper layouts, glow-heavy neon

IMPLEMENT
1. ThemeProvider + dark/light toggle plumbing (persist preference in localStorage key like stockflow:theme)
2. shadcn-based primitives (add via shadcn CLI or equivalent):
   Button, Input, Textarea, Select, Checkbox, Switch, Label,
   Dialog, AlertDialog, Sheet/Drawer, Tabs, Badge, Card, DropdownMenu, Popover,
   Tooltip, Separator, ScrollArea, Avatar, Skeleton
3. Layout primitives:
   - PageHeader (title, description, primary/secondary actions, breadcrumbs slot)
   - SectionHeader
   - Stat / KPI card (label, value, delta, icon, tone)
4. Feedback components:
   - EmptyState
   - ErrorState
   - LoadingSkeleton (table, page, cards)
   - ConfirmDialog (destructive + neutral variants)
5. PermissionGate component
   - Props: permission / anyOf / allOf, fallback (hide | disable), children
   - Stub permission resolver ok if authStore not ready — interface must be stable for Phase H
6. Enterprise DataTable (TanStack Table) — REQUIRED for all major lists later:
   - Global search
   - Column sorting
   - Pagination + page size
   - Column visibility toggle
   - Row selection
   - Bulk action bar slot
   - Status badges column helper
   - Row actions menu slot
   - Empty / loading / error states
   - Export action slot
   - Responsive behavior (horizontal scroll / priority columns)
7. Form helpers: FormField wrappers for React Hook Form + Zod
8. Chart wrapper components (Recharts) with entrance motion support and empty state
9. Motion helpers / variants respecting prefers-reduced-motion
10. Sonner toaster wired in app root (theme-aware)
11. StatusBadge component for ERP statuses (draft, approved, in-transit, reserved, etc.)
12. Money / INR formatter helper display component (₹, Indian grouping)
13. Date display helper using date-fns with Indian-friendly formats
14. A small /app/design-system preview route (dev-only or always-on for portfolio) showing:
    - Color tokens
    - Typography
    - Buttons / badges
    - Sample DataTable with mock rows
    - Dialog + ConfirmDialog
    - Theme toggle

QUALITY
- Accessible labels, focus rings using secondary blue
- Keyboard operable menus/dialogs
- Consistent spacing scale
- Components must compile under TypeScript strictness used by the project

OUT OF SCOPE
- Landing page marketing sections (Phase E)
- Login / 2FA screens (Phase F) — may use primitives later
- Domain stores / seed (Phase G)
- Full app shell sidebar (Phase H)
- Module CRUD screens

EXIT CRITERIA
- Shared components compile and are importable via @/components/...
- Theme toggle works on preview route
- Enterprise DataTable demo works with search/sort/pagination
- npm run build clean
- DEVELOPMENT_STATUS.md: Phase D = complete; next = Phase E

AFTER PHASE
Stop. Instruct user to open a NEW chat and paste docs/prompts/E-landing-page.md
```
