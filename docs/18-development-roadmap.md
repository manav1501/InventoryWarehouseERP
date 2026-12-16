# 18 — Development Roadmap

**Product:** STOCKFLOW ERP  
**Document:** 18 — Development Roadmap  
**Version:** 1.0  
**Status:** Implementation-ready  
**Scope:** Phased build plan (A–M) for frontend-only portfolio ERP

---

## 1. How to Use This Roadmap

- Execute phases **in order** unless a phase explicitly allows parallel work.
- Each phase lists **deliverables**, **dependencies**, **exit criteria**, and **relative effort**.
- Keep **`DEVELOPMENT_STATUS.md`** at repo root updated at every phase boundary and after each module lands (see §4). This file is the recovery brief when chat/context resets.
- Documentation phase (**B**) is the current foundation; implementation starts at **C**.

### Effort scale (relative order)

| Label | Meaning |
|-------|---------|
| XS | Hours |
| S | ~1 day |
| M | ~2–3 days |
| L | ~4–5 days |
| XL | ~1–2 weeks |
| XXL | Multi-week (module wave) |

Estimates assume one experienced React/TypeScript developer familiar with the docs set.

---

## 2. Phase Overview

```text
A Analyze repo
B Documentation          ← you are here when docs 01–20 complete
C Project architecture & deps
D Design system & shared components
E Landing page
F Auth + demo 2FA
G Zustand stores + seed
H App shell + RBAC
I All ERP modules
J Cross-module business logic
K Reports, charts, exports, notifications
L Animations, responsiveness, a11y
M Full QA & fixes
```

| Phase | Name | Effort | Depends on |
|-------|------|--------|------------|
| A | Analyze repo | XS–S | — |
| B | Documentation | L | A |
| C | Project architecture & deps | M | B |
| D | Design system & shared components | L | C |
| E | Landing page | S–M | D |
| F | Auth + demo 2FA | M | C, D |
| G | Zustand stores + seed | L | C, B (data model) |
| H | App shell + RBAC | M–L | F, G (auth+users min), D |
| I | All ERP modules | XXL | H, G |
| J | Cross-module business logic | L–XL | I (skeletons ok), G |
| K | Reports, charts, exports, notifications | L | J, I |
| L | Animations, responsiveness, a11y | M–L | I–K largely done |
| M | Full QA & fixes | L | L + checklists |

**Parallelism notes**

- **E** can overlap early **F/G** after tokens exist.
- **I** modules can be built in waves (masters → ops → commerce → admin).
- **J** should harden as each workflow module lands—do not defer all orchestration to the end.
- **K** notification hooks should be stubbed during **J**, polished in **K**.

---

## 3. Phase Details

### Phase A — Analyze Repo

**Goal:** Know what already exists; avoid duplicate scaffolding.

| | |
|--|--|
| **Deliverables** | Inventory of folders, existing docs, package state, gaps vs target stack |
| **Dependencies** | None |
| **Exit criteria** | Written notes (can live in `DEVELOPMENT_STATUS.md`): empty vs partial vs greenfield; list of docs present |
| **Effort** | XS–S |

**Activities**

- List `docs/*`, root configs, any `src/` stubs.
- Confirm frontend-only constraint and stack choices.
- Identify conflicts (e.g., wrong state library) before Phase C.

---

### Phase B — Documentation

**Goal:** Complete implementation-ready documentation set so coding does not invent product rules ad hoc.

| | |
|--|--|
| **Deliverables** | Docs 01–20 (overview through future enhancements), consistent terminology, demo credentials documented |
| **Dependencies** | A |
| **Exit criteria** | All required markdown present; cross-links valid; RBAC/modules/flows/architecture/QA/roadmap/acceptance agreed |
| **Effort** | L |

**This phase includes:** product, FR, modules, RBAC, IA, flows, data model, Zustand, design system, technical architecture, QA, roadmap, acceptance, future enhancements.

**Exit artifact:** `DEVELOPMENT_STATUS.md` section “Documentation: complete” with doc index.

---

### Phase C — Project Architecture & Dependencies

**Goal:** Vite + React + TypeScript app skeleton with dependencies and folder tree from [16](./16-technical-architecture.md).

| | |
|--|--|
| **Deliverables** | `package.json` scripts; Vite/TS/Tailwind/shadcn init; exact `src/` folder structure; path aliases (`@/`); ESLint/Prettier; base `styles/`; empty route shell |
| **Dependencies** | B |
| **Exit criteria** | `dev` server runs; `tsc` clean; folders match §3 of doc 16; deps installed: Zustand, RR, RHF, Zod, TanStack Table, Recharts, Framer Motion, Lucide, Sonner, date-fns, react-qr-code, jsPDF, xlsx |
| **Effort** | M |

**Non-goals:** Real feature UI beyond a placeholder page.

---

### Phase D — Design System & Shared Components

**Goal:** STOCKFLOW visual system and reusable primitives.

| | |
|--|--|
| **Deliverables** | CSS tokens (Navy/Blue/Emerald…); light/dark; shadcn theme wiring; `components/common|layout|forms|tables|charts|dialogs|dashboard` baselines; Story-less demo page or gallery route (optional) |
| **Dependencies** | C |
| **Exit criteria** | PageHeader, DataTable shell, FormField, StatusBadge, ConfirmDialog, Money/INR, EmptyState, Theme toggle primitive; matches [10](./10-ui-ux-design-system.md) |
| **Effort** | L |

---

### Phase E — Landing Page

**Goal:** Portfolio-first impression; brand hero; CTAs into demo.

| | |
|--|--|
| **Deliverables** | `/` landing: STOCKFLOW hero, tagline, Try Demo / Sign in, below-fold module/workflow story; frontend-only honesty |
| **Dependencies** | D (tokens/components); C (router) |
| **Exit criteria** | Brand test passes (doc 10); responsive; CTA routes work; no app shell on public page |
| **Effort** | S–M |

---

### Phase F — Auth + Demo 2FA

**Goal:** Demo authentication gate with fixed OTP.

| | |
|--|--|
| **Deliverables** | `/login`, `/demo`, `/2fa`, forgot/reset (simulated), session in `authStore`, `authService`, logout, returnTo |
| **Dependencies** | C, D; seed users can be minimal stub until G completes |
| **Exit criteria** | All planned demo emails work with `Demo@123` + OTP `123456`; invalid creds handled; MFA pending cannot access `/app` |
| **Effort** | M |

---

### Phase G — Zustand Stores + Seed

**Goal:** System of record + deterministic Indian demo world.

| | |
|--|--|
| **Deliverables** | Domain stores per [09](./09-zustand-state-management.md); persist + partialize; `seed/*` fixtures; `demoService.resetAll`; seedVersion in settings |
| **Dependencies** | C; B (data model); F can integrate when users seed lands |
| **Exit criteria** | Rehydrate works; reset reseeds; entities for all 18 modules present at least at list-density; no password secrets in persist dumps |
| **Effort** | L |

**Note:** Prefer stable IDs for deep-link demos.

---

### Phase H — App Shell + RBAC

**Goal:** Authenticated chrome with permission-aware navigation.

| | |
|--|--|
| **Deliverables** | AppShell, Sidebar, Topbar, breadcrumbs, command palette stub, notifications bell stub, `RequireAuth`/`RequireMfa`/`RequirePermission`, nav config from matrix, `/access-denied` |
| **Dependencies** | F, D, G (users/roles/permissions) |
| **Exit criteria** | 9 roles see correct menus; deep link denied for unauthorized; Super Admin sees all modules placeholders |
| **Effort** | M–L |

---

### Phase I — All ERP Modules

**Goal:** Ship UI for all 18 modules with seeded CRUD/workflow surfaces.

| Wave | Modules | Effort hint |
|------|---------|-------------|
| I1 Masters | Products, Warehouses, Suppliers, Customers | L |
| I2 Stock ops | Inventory, Transfers, Batch/Serial, Barcode | XL |
| I3 Commerce | Procurement, Sales, Returns | XL |
| I4 Insight/Admin | Dashboard, Finance, Reports (basic), Notifications, Users, Audit, Settings | L–XL |

| | |
|--|--|
| **Deliverables** | Pages + module components per [04](./04-modules-and-feature-breakdown.md); routes wired; forms Zod-validated; tables filter/page |
| **Dependencies** | H, G |
| **Exit criteria** | Super Admin can open every module with non-empty seed (or intentional empty with CTA); Must-level features present even if orchestration polished in J |
| **Effort** | XXL |

Update `DEVELOPMENT_STATUS.md` **per module** as Done vs In Progress.

---

### Phase J — Cross-Module Business Logic

**Goal:** Make workflows real across stores via domain services.

| | |
|--|--|
| **Deliverables** | Hardened `*Service` orchestration: GRN, ship SO, transfer complete, adjustments, returns dispositions; status machines; available qty guards; audit+notification side effects; Vitest for transitions/FIFO/WAC/RBAC |
| **Dependencies** | I module UIs (or thin UI); G stores |
| **Exit criteria** | E2E manual paths for PO, SO, Transfer pass stock integrity; illegal transitions blocked; Vitest green for core calcs |
| **Effort** | L–XL |

---

### Phase K — Reports, Charts, Exports, Notifications

**Goal:** Demo-ready insight layer.

| | |
|--|--|
| **Deliverables** | Dashboard/report Recharts from selectors; CSV/XLSX/PDF exports; notification center + toasts wired to domain events; finance valuation views polished |
| **Dependencies** | J (correct numbers); I pages |
| **Exit criteria** | Charts change when seed/workflow state changes; exports download; notifications readable/dismissible; Auditor can export audit |
| **Effort** | L |

---

### Phase L — Animations, Responsiveness, Accessibility

**Goal:** Portfolio polish without harming density.

| | |
|--|--|
| **Deliverables** | Framer Motion shell/page transitions; reduced-motion respect; responsive QA fixes; focus rings; keyboard dialogs; aria labels on icon buttons; command palette UX finish |
| **Dependencies** | I–K largely complete |
| **Exit criteria** | [17](./17-testing-and-quality-assurance.md) responsive/theme/a11y checks pass; no motion sickness defaults |
| **Effort** | M–L |

---

### Phase M — Full QA & Fixes

**Goal:** Release-candidate hardening.

| | |
|--|--|
| **Deliverables** | Completed manual checklists; bug fixes S0–S2; console/TS zero on demo paths; acceptance sign-off vs [19](./19-acceptance-criteria.md); README final; optional Playwright smoke |
| **Dependencies** | L |
| **Exit criteria** | All acceptance criteria pass; `DEVELOPMENT_STATUS.md` marks **v1 demo-ready**; demo reset verified |
| **Effort** | L |

---

## 4. DEVELOPMENT_STATUS.md Maintenance

**Path:** `/DEVELOPMENT_STATUS.md` (repo root)

**Purpose:** After context loss, any agent or human can resume without re-reading the entire chat.

### Required sections

```markdown
# STOCKFLOW ERP — Development Status

## Current phase
## Last updated
## Completed phases (A–M checklist)
## Module status table (18 rows: Not started | In progress | Done)
## Known blockers
## Demo credentials (pointer)
## Next 3 tasks
## Notes for agents (files touched, decisions)
```

### Update rules

| When | Update |
|------|--------|
| Phase exit | Check off phase; write exit evidence |
| Module Done | Flip module row; link QA notes |
| Blocker found | Add to blockers with severity |
| Architecture decision | One-line ADR-style note |
| Context reset | Read this file **before** coding |

**Do not** duplicate full specs—link to `docs/*`.

---

## 5. Suggested Build Order (Modules Inside Phase I)

1. Settings (theme + reset shell) + Users (role switch)
2. Products → Warehouses → Inventory
3. Suppliers → Procurement
4. Customers → Sales → Returns
5. Transfers → Batch/Serial → Barcode
6. Finance → Dashboard → Reports
7. Notifications → Audit (enrich throughout)

Orchestration (**J**) starts as soon as Inventory + Procurement exist.

---

## 6. Risk Checkpoints

| Checkpoint | After phase | Fail signal |
|------------|-------------|-------------|
| Docs freeze | B | Open product questions blocking UI |
| Skeleton runs | C | Tooling instability |
| Auth demo works | F | Cannot switch personas |
| Seed credible | G | Empty/toy data |
| RBAC trustworthy | H | Auditor can mutate |
| Workflows honest | J | Stock desync |
| Polish bar | L–M | Feels like CRUD template |

---

## 7. Out of Scope During A–M

Deferred to [20 — Future Enhancements](./20-future-enhancements.md): real backend, real auth/2FA providers, multi-tenant, EDI, RF gun WMS, AI forecasting, native mobile, offline PWA sync, Tally/Zoho, live FX, websockets, etc.

---

## 8. Related Documents

| Doc | Role |
|-----|------|
| [16 — Architecture](./16-technical-architecture.md) | Folder & layering rules for C+ |
| [17 — QA](./17-testing-and-quality-assurance.md) | Exit tests for M |
| [19 — Acceptance](./19-acceptance-criteria.md) | Final gate |
| [04 — Modules](./04-modules-and-feature-breakdown.md) | Phase I scope |
| [09 — Zustand](./09-zustand-state-management.md) | Phase G/J |

---

## 9. Document Control

| Version | Date | Notes |
|---------|------|-------|
| 1.0 | 2026-03-15 | Initial A–M roadmap |
