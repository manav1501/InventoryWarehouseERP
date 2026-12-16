# STOCKFLOW ERP — Implementation Plan

**Status:** Documentation complete · Implementation not started  
**Mode:** Frontend-only portfolio ERP  
**Quality bar:** Premium enterprise SaaS (CareSuite-class landing + NetSuite/Fiori-class app UX)

---

## 0. Guiding principles

1. **Documentation is the contract.** Implement against docs 01–20; do not invent conflicting workflows.
2. **Domain services own stock math.** UI calls services; services update stores transactionally.
3. **No placeholders for core modules.** Every sidebar destination ships with working CRUD/workflows.
4. **Persist honestly.** Session + domain data in Zustand persist; never persist plaintext passwords.
5. **Demo coherence.** Seed data must be interconnected and deterministic.
6. **Update `DEVELOPMENT_STATUS.md` after every phase.**

---

## 1. Phase plan (execution order)

### Phase A — Repository analysis ✅

| Item | Detail |
|------|--------|
| Deliverables | Confirm empty/greenfield repo; docs folder present |
| Exit | Repo inspected; no conflicting app scaffold |
| Status | Complete |

### Phase B — Complete documentation ✅

| Item | Detail |
|------|--------|
| Deliverables | `docs/00`–`docs/22`, `DEVELOPMENT_STATUS.md` |
| Exit | All 20 product docs + plan + prompt exist and are implementation-ready |
| Status | Complete (this phase) |

### Phase C — Project architecture & dependencies

| Item | Detail |
|------|--------|
| Deliverables | Vite + React + TS project; Tailwind; shadcn/ui; all stack deps; base folder structure from doc 16; path aliases; ESLint/Prettier; Vitest |
| Stack | React, TypeScript, Vite, Tailwind, shadcn/ui, Zustand + persist, React Router, RHF, Zod, TanStack Table, Recharts, Framer Motion, Lucide, Sonner, date-fns, react-qr-code, jsPDF, xlsx |
| Exit | `npm run dev` boots; `npm run build` succeeds; empty routes shell renders |

### Phase D — Design system & shared components

| Item | Detail |
|------|--------|
| Deliverables | CSS variables (light/dark); typography; Button/Input/Dialog/Drawer/Tabs/Badge; Enterprise `DataTable`; KPI card; Empty/Error/Skeleton; PermissionGate; Theme provider; motion helpers with `prefers-reduced-motion` |
| Exit | Story-like demo page or module sandbox showing tokens + table + dialog |

### Phase E — Public landing page

| Item | Detail |
|------|--------|
| Deliverables | Full marketing landing per Phase 4 brief + doc 10 |
| Must include | Animated nav, hero (“Take Complete Control…”), dual CTAs, dashboard preview, stats, feature sections, FAQ, final CTA, premium footer |
| Quality bar | CareSuite-class: brand-first hero, real section purpose, illustrative content labeled, no fake verified testimonials |
| Exit | `/` is conversion-ready and responsive; Demo CTA routes to login |

### Phase F — Authentication & demo 2FA

| Item | Detail |
|------|--------|
| Deliverables | Login, demo account selector, forgot/reset simulation, OTP screen, profile setup, session expired, access denied |
| Rules | Credentials in demo config only; OTP `123456`; remember-device simulation; no password persist |
| Exit | All 9 roles can complete login → OTP → app entry |

### Phase G — Zustand stores & seed data

| Item | Detail |
|------|--------|
| Deliverables | All stores from doc 09; TypeScript entities from doc 08; deterministic seed (doc 15); demo reset |
| Exit | Hydrated app shows non-empty dashboard metrics from seed; refresh keeps data |

### Phase H — Application shell & RBAC

| Item | Detail |
|------|--------|
| Deliverables | Collapsible sidebar, topbar, breadcrumbs, command palette, global search, warehouse selector, notifications bell, profile menu, route guards, role-filtered nav |
| Exit | Each role sees correct menu; unauthorized routes show access denied |

### Phase I — ERP modules (wave build)

Build in dependency order — do not parallelize waves that share stock invariants until services exist.

| Wave | Modules |
|------|---------|
| I1 | Settings (company/currency), Users & Teams, Audit Logs, Notifications |
| I2 | Products & SKU, Categories/Brands/UOM, Barcode/QR display |
| I3 | Warehouses, Locations/Zones hierarchy, visual layout |
| I4 | Inventory balances, ledger, adjustments, cycle count, valuation views |
| I5 | Suppliers, Procurement (PR/PO/GRN), receiving |
| I6 | Customers, Sales orders (reserve/pick/pack/ship), invoices simulation |
| I7 | Stock transfers E2E |
| I8 | Batch & Serial, Returns |
| I9 | Finance summaries, Reports center, Barcode operations simulations |
| I10 | Executive Dashboard wired to live selectors |

| Exit per module | List + create/edit/delete (or read-only for Auditor), filters, pagination, empty/error states, toasts, audit entries where required |

### Phase J — Cross-module business logic

| Item | Detail |
|------|--------|
| Deliverables | Domain services: GRN receive, SO reserve/ship, transfer dispatch/receive, adjustments, returns dispositions, notification emitters, audit writers |
| Exit | Scripted E2E manual paths pass; stock never duplicates; available formula holds |

### Phase K — Reports, charts, exports, notifications

| Item | Detail |
|------|--------|
| Deliverables | All reports in doc 13; Recharts from state; CSV/XLSX/PDF; notification preferences + mark read |
| Exit | Exports download real files; charts change with filters |

### Phase L — Motion, responsiveness, accessibility

| Item | Detail |
|------|--------|
| Deliverables | Page/sidebar/modal/chart motions; mobile drawer; keyboard nav; focus states; reduced motion |
| Exit | Desktop/tablet/mobile usable; axe-critical issues cleared on key pages |

### Phase M — Full QA & hardening

| Item | Detail |
|------|--------|
| Deliverables | Vitest for stock/RBAC/transitions/valuation; manual checklist from doc 17; fix TS/console/route bugs |
| Exit | Acceptance criteria in doc 19 fully checked |

---

## 2. Workstream dependencies

```text
Docs (B)
  → Scaffold (C)
    → Design system (D)
      → Landing (E) ──┐
      → Auth (F) ─────┼→ Shell + RBAC (H)
      → Stores/Seed (G)┘
            → Modules (I) → Domain services polish (J)
                              → Reports/Exports (K)
                                → Polish (L) → QA (M)
```

Landing (E) can proceed in parallel with Auth (F) and early Stores (G) after Design system (D).

---

## 3. Definition of done (global)

- [ ] TypeScript build clean
- [ ] No console errors on happy paths
- [ ] All sidebar routes resolve to real screens
- [ ] Persistence survives refresh
- [ ] Demo reset restores deterministic seed
- [ ] Cross-module stock invariants hold
- [ ] RBAC blocks unauthorized actions
- [ ] Landing + auth + app feel commercially polished

---

## 4. Risk register (implementation)

| Risk | Mitigation |
|------|------------|
| Scope explosion | Wave modules; ship services early; track in `DEVELOPMENT_STATUS.md` |
| Inconsistent stock math | Single `inventoryService` + unit tests |
| Giant components | Feature folders; shared DataTable; hooks for queries |
| Weak landing | Follow CareSuite-class composition; brand-first hero; real CTAs |
| Auth overclaim | Security disclosure on login/2FA pages |

---

## 5. Immediate next action

**Start Phase C:** scaffold Vite React-TS app, install dependencies, create folder structure from `docs/16-technical-architecture.md`, wire React Router skeleton, initialize Tailwind + shadcn/ui, create empty `DEVELOPMENT_STATUS` updates as work proceeds.

Do not skip to dashboards before stores, seed, and shell foundations exist.
