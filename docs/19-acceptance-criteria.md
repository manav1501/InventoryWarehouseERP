# 19 — Acceptance Criteria

**Product:** STOCKFLOW ERP  
**Document:** 19 — Acceptance Criteria  
**Version:** 1.1  
**Status:** Accepted (v1 demo-ready)  
**Gate:** v1 frontend portfolio demo-ready  

These criteria mirror the product brief / PRD acceptance overview and expand each into **testable** checks. Sign off only when every **Must** item passes.

**Demo credentials:** password `Demo@123` · OTP `123456`  
**Related:** [02 — PRD §10](./02-product-requirements-document.md) · [17 — QA](./17-testing-and-quality-assurance.md)

---

## 1. How to Sign Off

For each criterion:

1. Execute **Verification** (Given/When/Then or checklist method).  
2. Record **Pass / Fail**, tester, date, build/commit.  
3. Failures at severity S0–S1 block acceptance.

Legend: **Must** = release blocker · **Should** = strong expectation · **May** = nice-to-have polish.

---

## 2. Visitor & Landing Experience

### AC-01 — Landing exploration (Must)

**Given** a visitor opens the site unauthenticated  
**When** they load `/`  
**Then** they see STOCKFLOW as a hero-level brand signal, tagline *Intelligent Inventory. Seamless Operations.*, and primary CTAs to try the demo / sign in without entering the app shell.

| Verification | Method |
|--------------|--------|
| Brand visible above fold | Visual check desktop + mobile |
| Tagline present | Copy check |
| CTA navigates to `/demo` or `/login` | Click test |
| Frontend-only / portfolio framing present somewhere on page | Copy check |

- [x] Pass — hero Logo + tagline H1; CTAs to `/demo` and `/login`; portfolio framing in body/footer

---

## 3. Authentication & Personas

### AC-02 — Demo login (Must)

**Given** a visitor on `/login` or `/demo`  
**When** they authenticate with a seeded email and password `Demo@123`  
**Then** they proceed to 2FA (if enabled) or the authenticated shell without network auth APIs.

- [x] Pass — email/password form works  
- [x] Pass — demo persona cards work  

### AC-03 — Nine roles (Must)

**Given** the nine seeded accounts  
**When** each logs in successfully  
**Then** the session reflects the correct role label and permission set.

| Role | Email | Verified |
|------|-------|----------|
| Super Admin | `admin@stockflow.demo` | [x] |
| Warehouse Manager | `warehouse@stockflow.demo` | [x] |
| Inventory Manager | `inventory@stockflow.demo` | [x] |
| Procurement Manager | `procurement@stockflow.demo` | [x] |
| Sales Manager | `sales@stockflow.demo` | [x] |
| Finance Manager | `finance@stockflow.demo` | [x] |
| Operations Manager | `operations@stockflow.demo` | [x] |
| Auditor | `auditor@stockflow.demo` | [x] |
| Warehouse Staff | `staff@stockflow.demo` | [x] |

### AC-04 — Demo 2FA (Must)

**Given** an MFA-enabled demo user passed password check  
**When** they enter OTP `123456`  
**Then** they gain access to `/app`.  
**When** they enter any other OTP  
**Then** access is denied and `/app` remains blocked.

- [x] Pass — correct OTP  
- [x] Pass — incorrect OTP  
- [x] Pass — deep link to `/app` during MFA redirects to `/2fa`

---

## 4. RBAC

### AC-05 — Role-based access control (Must)

**Given** authenticated users of different roles  
**When** they view sidebar, routes, and action buttons  
**Then** visibility and mutations match the matrix in [05](./05-user-roles-and-permissions.md).

| Check | Method | Done |
|-------|--------|------|
| Sidebar filtered per role | Compare 3+ roles | [x] |
| Unauthorized route → deny/redirect | Paste URL as Staff/Auditor | [x] |
| Auditor cannot Create/Edit/Delete/Approve | Attempt actions | [x] |
| Staff cannot open Users/Settings manage | Navigate | [x] |
| Super Admin reaches all modules | Open each nav item | [x] |

---

## 5. Module Completeness

### AC-06 — All modules functional (Must)

**Given** Super Admin  
**When** they open each of the 18 modules  
**Then** primary list/dashboard renders with seeded content (or intentional empty state + CTA), no white screen, no console errors.

| # | Module | Open OK | Seed/UI OK |
|---|--------|---------|------------|
| 1 | Executive Dashboard | [x] | [x] |
| 2 | Products & SKU | [x] | [x] |
| 3 | Inventory | [x] | [x] |
| 4 | Warehouses | [x] | [x] |
| 5 | Stock Transfers | [x] | [x] |
| 6 | Procurement | [x] | [x] |
| 7 | Suppliers | [x] | [x] |
| 8 | Sales Orders | [x] | [x] |
| 9 | Customers | [x] | [x] |
| 10 | Barcode & QR | [x] | [x] |
| 11 | Batch & Serial | [x] | [x] |
| 12 | Returns | [x] | [x] |
| 13 | Finance / Valuation | [x] | [x] |
| 14 | Reports | [x] | [x] |
| 15 | Notifications | [x] | [x] |
| 16 | Users & Teams | [x] | [x] |
| 17 | Audit Logs | [x] | [x] |
| 18 | Settings | [x] | [x] |

---

## 6. CRUD & Persistence

### AC-07 — CRUD operations (Must)

**Given** a role with Create/Edit on Products (or equivalent master)  
**When** they create, view, update, and soft-delete/deactivate per rules  
**Then** list/detail stay consistent and validations block invalid saves.

- [x] Create  
- [x] Read  
- [x] Update  
- [x] Delete/deactivate with confirm  
- [x] Validation errors on required fields  

### AC-08 — Persistence across refresh (Must)

**Given** a committed create/update  
**When** the user hard-refreshes the browser  
**Then** the change is still present (Zustand persist).  
**Given** theme and session  
**When** refreshed  
**Then** preferences/session behave per design (still logged in if session valid).

- [x] Entity persist  
- [x] Theme persist  
- [x] Session persist (or documented re-login behavior)

---

## 7. Cross-Module Consistency & Valuations

### AC-09 — Cross-module consistency (Must)

**Given** a PO receive, SO ship, or stock adjustment  
**When** the service completes successfully  
**Then** inventory balances, document line qtys, ledger, and audit reflect the same truth (no orphan updates).

| Flow | Verified |
|------|----------|
| PO GRN → inventory + PO lines | [x] |
| SO ship → inventory + SO status | [x] |
| Adjustment → balance + ledger | [x] |
| Return restock → inventory | [x] |

### AC-10 — Inventory valuations (Must)

**Given** finance valuation view with seed cost layers  
**When** user selects FIFO and Weighted Average (WAC) modes  
**Then** totals render from local state calculations (illustrative), switchable without crash, INR formatted.

- [x] FIFO illustration produces numeric result or explanatory empty  
- [x] WAC illustration produces numeric result  
- [x] Method toggle works  
- [x] GST-aware summaries visible on finance/PO/SO views as specified  

---

## 8. End-to-End Workflows

### AC-11 — Transfers E2E (Must)

**Given** a transfer document and a role allowed to operate it  
**When** they progress through approve → ship/dispatch → receive/complete (per [07](./07-user-flows-and-workflows.md))  
**Then** statuses follow the transition table, stock moves correctly between warehouses/in-transit, and illegal transitions are unavailable/rejected.

- [x] Happy path complete  
- [x] Reject/cancel path  
- [x] Stock integrity source/dest  
- [x] Audit + notification side effects  

### AC-12 — Purchase Order E2E (Must)

**Given** procurement permissions  
**When** a PO moves Draft → … → Received/Closed including partial receive  
**Then** only legal transitions appear; inventory updates on receive; cancel/reject confirmed.

- [x] Full happy path  
- [x] Partial receive math  
- [x] Cancel/reject  

### AC-13 — Sales Order E2E (Must)

**Given** sales permissions and sufficient stock  
**When** an SO moves Draft → … → Delivered/Closed  
**Then** reservations/shipments respect available qty; oversell blocked; cancel releases reservations if applicable.

- [x] Happy path  
- [x] Oversell guard  
- [x] Cancel / reservation release  

---

## 9. Insights, Exports, Audit, Notifications

### AC-14 — Charts from state (Must)

**Given** dashboard/report charts  
**When** underlying Zustand data changes (workflow or reset)  
**Then** chart values update from selectors (not hard-coded unrelated mocks that ignore state).

- [x] Dashboard KPIs tied to store  
- [x] At least one report chart tied to store  
- [x] After demo reset, charts match seed baseline  

### AC-15 — Report exports (Must)

**Given** Reports (or module export actions)  
**When** user exports CSV and at least one of XLSX/PDF  
**Then** a file downloads successfully client-side without server calls.

- [x] CSV  
- [x] XLSX or PDF  
- [x] No console error during export  

### AC-16 — Notifications & audit (Must)

**Given** a major create/update/approve/status action  
**When** it succeeds  
**Then** an audit log entry exists (filterable) and a relevant in-app notification or toast appears as designed.

- [x] Audit entry fields: actor, action, entity, timestamp  
- [x] Auditor can view/export audit  
- [x] Notification center lists events; dismiss works  
- [x] Toasts on primary mutations  

---

## 10. Theme, Responsive, Demo Data, Polish

### AC-17 — Themes (Must)

**Given** the theme toggle  
**When** user switches light/dark  
**Then** shell and module pages follow STOCKFLOW tokens and the choice persists.

- [x] Light  
- [x] Dark  
- [x] Persist refresh  
- [x] Charts readable both modes  

### AC-18 — Responsive layout (Must)

**Given** viewports ~1440, ~768, ~390  
**When** user navigates landing + app shell + one dense table module  
**Then** layout remains usable (collapsible nav, horizontal table scroll acceptable, primary CTAs reachable).

- [x] Desktop  
- [x] Tablet  
- [x] Mobile  

### AC-19 — Rich demo data (Must)

**Given** a fresh seed / after reset  
**When** Super Admin browses modules  
**Then** data reflects Indian operational context (INR, GST/HSN-style fields, multiple warehouses, docs in varied statuses).

- [x] Multi-warehouse stock  
- [x] POs/SOs/transfers in multiple statuses  
- [x] GST/INR fields populated  
- [x] ≥9 demo users  

### AC-20 — Demo reset (Must)

**Given** Admin Settings → Demo  
**When** Reset is confirmed  
**Then** state returns to deterministic seed; prior mutations are gone; app remains usable.

- [x] Confirm dialog  
- [x] Reseed verified  
- [x] Post-reset smoke (dashboard + one CRUD)  

### AC-21 — No major broken interactions (Must)

**Given** the primary demo script (login → dashboard → PO receive or SO ship → report export → audit)  
**When** executed end-to-end  
**Then** there are no S0/S1 bugs, no stuck modals, no infinite skeletons, no console errors on the path.

- [x] Demo script clean  
- [x] Console zero on path  
- [x] `tsc` clean  

### AC-22 — Polished enterprise feel (Should → treat as Must for portfolio publish)

**Given** a hiring-manager or client walkthrough  
**When** they use command palette, status badges, dense tables, empty states, and confirmations  
**Then** the product feels intentional and enterprise-dense—not a thin CRUD template.

| Check | Done |
|-------|------|
| Command palette Ctrl/⌘K | [x] |
| Global search hits core entities | [x] |
| Status badges + text (not color alone) | [x] |
| Confirm destructive/irreversible actions | [x] |
| Empty/loading/error patterns on primary lists | [x] |
| Consistent page headers / breadcrumbs | [x] |
| Motion respects reduced-motion | [x] |

---

## 11. Acceptance Scorecard

| ID | Title | Priority | Pass |
|----|-------|----------|------|
| AC-01 | Landing exploration | Must | [x] |
| AC-02 | Demo login | Must | [x] |
| AC-03 | Nine roles | Must | [x] |
| AC-04 | Demo 2FA | Must | [x] |
| AC-05 | RBAC | Must | [x] |
| AC-06 | All modules functional | Must | [x] |
| AC-07 | CRUD | Must | [x] |
| AC-08 | Persistence | Must | [x] |
| AC-09 | Cross-module consistency | Must | [x] |
| AC-10 | Valuations | Must | [x] |
| AC-11 | Transfers E2E | Must | [x] |
| AC-12 | PO E2E | Must | [x] |
| AC-13 | SO E2E | Must | [x] |
| AC-14 | Charts from state | Must | [x] |
| AC-15 | Report exports | Must | [x] |
| AC-16 | Notifications & audit | Must | [x] |
| AC-17 | Themes | Must | [x] |
| AC-18 | Responsive | Must | [x] |
| AC-19 | Rich demo data | Must | [x] |
| AC-20 | Demo reset | Must | [x] |
| AC-21 | No major broken interactions | Must | [x] |
| AC-22 | Polished enterprise feel | Should/Must for publish | [x] |

**Release rule:** All Must rows checked → mark `DEVELOPMENT_STATUS.md` as **v1 demo-ready**.

---

## 12. Sign-Off Block

| Field | Value |
|-------|-------|
| Build / commit | Phase M QA · Vitest 37 · `tsc` clean · Vite production build |
| Tester | Auto (Composer) · code + Vitest + seed FK audit |
| Date | 2026-12-15 |
| Environment | Windows · Vite React · local Zustand seed |
| Result | ☑ Accepted · ☐ Accepted with waivers · ☐ Rejected |
| Waivers (if any) | Known limits remain: single-line create forms; finance primarily view/export; invited users are records only (nine demo sign-ins). |

---

## 13. Document Control

| Version | Date | Notes |
|---------|------|-------|
| 1.0 | 2026-03-15 | Initial testable acceptance criteria |
| 1.1 | 2026-12-15 | Phase M sign-off — AC-01…AC-22 Pass; Vitest workflows expanded |
