# PHASE L — Motion, Responsiveness & Accessibility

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

PHASE L — ANIMATIONS, RESPONSIVE UX, ACCESSIBILITY

Goal: Polish motion, responsive layouts, and accessibility without breaking ERP workflows. Keep motion elegant — not excessive.

Read first: DEVELOPMENT_STATUS.md, docs/10-ui-ux-design-system.md, docs/11, docs/17.

FRAMER MOTION (elegant, not noisy)
- Page transitions
- Sidebar open/close animations
- Modal / drawer / sheet transitions
- Dropdown / popover polish
- Dashboard card entrances
- Chart entrances
- Hover micro-interactions (subtle)
- Loading skeleton polish
- Toast polish
- Landing page animations
HARD REQUIREMENT: Respect prefers-reduced-motion everywhere (disable or simplify transforms/opacity timelines).

RESPONSIVE
- Desktop, laptop, tablet, mobile breakpoints
- Collapsible sidebar + mobile drawer navigation
- Dense tables adapt: horizontal scroll and/or prioritized columns and/or detail drawers
- Forms and filter bars usable on narrow viewports
- Landing + login + dashboard usable on mobile

ACCESSIBILITY
- Semantic HTML landmarks and headings
- Full keyboard navigation for shell, tables, dialogs, menus
- Visible focus rings
- Dialog title/description labeling (aria)
- Color contrast meeting WCAG AA for text/actions
- Screen-reader labels for icon-only buttons
- Skip-to-content link if needed
- Form error announcements (aria-live / associated messages)
- Theme toggle polish; command palette keyboard UX

VERIFY
- Light + dark theme remain correct with motion
- No layout breakage of core CRUD / workflow screens
- Do not introduce dead controls while polishing

OUT OF SCOPE THIS PHASE
Full acceptance checklist sign-off (Phase M); optional portfolio README/screenshots (Phase N).

EXIT CRITERIA
- Reduced-motion path verified
- Desktop / tablet / mobile usable for core flows
- No major a11y blockers on login, landing, dashboard, and major tables
- TypeScript/build clean
- Update DEVELOPMENT_STATUS.md → Phase L complete; next = Phase M
```
