# 17 — Testing and Quality Assurance

**Product:** STOCKFLOW ERP  
**Document:** 17 — Testing & Quality Assurance  
**Version:** 1.0  
**Status:** Implementation-ready  
**Scope:** Manual QA, automated unit tests (Vitest), optional Playwright smoke, Definition of Done

---

## 1. Quality Policy

| Policy | Requirement |
|--------|-------------|
| **Console zero** | No uncaught errors or React warnings in primary demo paths |
| **TypeScript zero** | `tsc --noEmit` clean; no `any` escapes for domain entities without justification |
| **RBAC integrity** | Auditor cannot mutate; Staff cannot reach Admin; matrix matches [05](./05-user-roles-and-permissions.md) |
| **Persistence integrity** | Committed CRUD survives hard refresh |
| **Cross-module integrity** | Stock, PO/SO, transfers, audit, notifications stay consistent after workflows |
| **Demo recoverability** | Reset restores deterministic seed |

**Demo credentials (all roles):** password `Demo@123` · OTP `123456`

---

## 2. Test Pyramid (Frontend-Only)

```text
        ┌──────────────────┐
        │ Playwright smoke │  Optional / later
        │ (happy paths)    │
        └────────▲─────────┘
                 │
        ┌────────┴─────────┐
        │ Manual QA        │  Required every release candidate
        │ checklists       │
        └────────▲─────────┘
                 │
        ┌────────┴─────────┐
        │ Vitest           │  Required for pure business logic
        │ (services/calc)  │
        └──────────────────┘
```

There is **no** API contract testing. Prefer testing pure functions and services with in-memory store state.

---

## 3. Environments & Prep

| Item | Action |
|------|--------|
| Browser | Chrome + one of Edge/Firefox; spot-check Safari if available |
| Viewport | 1440×900 desktop; 768 tablet; 390 mobile |
| Storage | Clear site data before “fresh seed” scenarios; use Reset for “known good” |
| Theme | Run critical paths in **light** and **dark** |
| Role | Use demo persona cards / emails from [05](./05-user-roles-and-permissions.md) |
| Tools | DevTools Console + Network (expect **no** product API calls) |

---

## 4. Manual QA Checklists

Use checkboxes in PR / release notes. Mark **Pass / Fail / N/A** with notes.

### 4.1 Authentication

| # | Check | Steps | Pass criteria |
|---|-------|-------|---------------|
| A1 | Landing → Login | Open `/` → CTA Sign in / Try Demo | Login route loads; brand visible |
| A2 | Valid login | Email `admin@stockflow.demo` + `Demo@123` | Proceeds to 2FA (if MFA on) or `/app` |
| A3 | Invalid password | Wrong password | Inline/toast error; no session |
| A4 | Unknown email | Fake email | Clear error; no crash |
| A5 | Logout | User menu → Logout | Session cleared; `/login`; back-button doesn’t restore shell data actions |
| A6 | Session expiry UI | Trigger expired state (settings or mock clock if available) | `/session-expired` or re-auth prompt |
| A7 | Return URL | Hit `/app/products` while logged out → login → success | Lands on intended deep link |

### 4.2 Demo Roles (9 personas)

For **each** email below: login + OTP → land on dashboard → confirm role label in user menu.

| Role | Email |
|------|-------|
| Super Admin | `admin@stockflow.demo` |
| Warehouse Manager | `warehouse@stockflow.demo` |
| Inventory Manager | `inventory@stockflow.demo` |
| Procurement Manager | `procurement@stockflow.demo` |
| Sales Manager | `sales@stockflow.demo` |
| Finance Manager | `finance@stockflow.demo` |
| Operations Manager | `operations@stockflow.demo` |
| Auditor | `auditor@stockflow.demo` |
| Warehouse Staff | `staff@stockflow.demo` |

| # | Check | Pass criteria |
|---|-------|---------------|
| R1 | All 9 logins succeed | Each reaches authenticated shell |
| R2 | Demo select page | `/demo` can pick persona and continue |
| R3 | Role-appropriate home | No blank crash; KPIs or empty-allowed states render |

### 4.3 Two-Factor Authentication (2FA)

| # | Check | Steps | Pass criteria |
|---|-------|-------|---------------|
| T1 | OTP required | Login MFA-enabled user | `/2fa` shown; shell not accessible yet |
| T2 | Correct OTP | Enter `123456` | Access `/app` |
| T3 | Wrong OTP | Enter `000000` | Error; stay on 2FA |
| T4 | OTP lockout UX (if implemented) | Multiple failures | Message; no TS crash |
| T5 | Bypass attempt | Navigate `/app` during MFA pending | Redirect to `/2fa` |

### 4.4 RBAC

| # | Check | Verification |
|---|-------|--------------|
| P1 | Sidebar filtering | As Auditor / Staff / Sales — menu items match matrix |
| P2 | Direct URL deny | As Auditor open a mutate-only URL if any; as Staff open `/app/settings` or `/app/users` | Access denied or redirect |
| P3 | Button hiding | Auditor: no Create/Edit/Delete/Approve on products/PO/SO | Controls absent or disabled |
| P4 | Approve verb | Role without Approve cannot approve transfer/PO | Action hidden/blocked + toast |
| P5 | Super Admin full access | All 18 modules visible and openable |
| P6 | Staff operational limits | Can progress allowed statuses; cannot manage users/settings |

### 4.5 CRUD (per master / document module)

Apply to Products, Warehouses, Suppliers, Customers, and document create flows (PO/SO/Transfer/Adjustment) as permitted:

| # | Check | Pass criteria |
|---|-------|---------------|
| C1 | Create | New entity appears in list; toast success |
| C2 | Read / detail | Detail shows saved fields (GST/HSN/INR where applicable) |
| C3 | Update | Edit persists; list reflects change |
| C4 | Delete / soft-deactivate | Confirmation required; references blocked or soft-deactivated per rules |
| C5 | Validation | Submit empty required fields → Zod/RHF errors; no partial corrupt row |
| C6 | Cancel | Cancel/back discards dirty form without writing |

### 4.6 Persistence & Refresh

| # | Check | Steps | Pass criteria |
|---|-------|-------|---------------|
| S1 | CRUD survives refresh | Create product → hard refresh | Product still present |
| S2 | Session survives refresh | Login → refresh | Still authenticated (unless designed otherwise) |
| S3 | Theme survives refresh | Toggle dark → refresh | Theme restored |
| S4 | In-progress MFA | Mid-2FA refresh | Safe re-entry; no half-open shell |
| S5 | Corrupt storage recovery | (Dev) break JSON → reload | Reseed/recovery path; no white screen |

### 4.7 Cross-Module Updates

| # | Scenario | Expect |
|---|----------|--------|
| X1 | Receive PO (GRN) | PO received qty ↑; inventory onHand ↑; ledger entry; notification; audit |
| X2 | Ship SO | Reserved/onHand ↓; SO status progresses; ledger; audit |
| X3 | Complete transfer | Source ↓ dest ↑ (or in-transit rules); both warehouses consistent |
| X4 | Stock adjustment | Balance + ledger + audit reason |
| X5 | Return restock | Inventory ↑ per disposition; return status updated |
| X6 | Delete blocked | Cannot delete SKU referenced by open docs (or soft-deactivate only) |

### 4.8 Stock Calculations

| # | Check | Pass criteria |
|---|-------|---------------|
| Q1 | Available | Matches formula from settings/policy (`onHand − reserved − …`) |
| Q2 | Low stock | Badge/notification when `onHand <= reorderLevel` |
| Q3 | Oversell guard | Cannot ship more than available (validation error) |
| Q4 | Partial receive | PO line open qty correct after partial GRN |
| Q5 | Multi-warehouse | Same SKU balances independent per warehouse |
| Q6 | Batch/serial constrained | Products with flags require batch/serial on issue/receive |

### 4.9 PO / SO / Transfer Workflows

Use transition tables from [07 — User Flows](./07-user-flows-and-workflows.md).

| # | Check | Pass criteria |
|---|-------|---------------|
| W1 | PO happy path | Draft → … → Received/Closed with legal transitions only |
| W2 | PO reject/cancel | Confirmation; terminal state; no further illegal moves |
| W3 | SO happy path | Draft → … → Delivered/Closed |
| W4 | SO cancel | Stock reservations released if any |
| W5 | Transfer approve → ship → receive | Status gates by role; stock correct at each step |
| W6 | Illegal transition | UI does not offer; API/service rejects if forced |
| W7 | Seed coverage | Seed contains docs already mid-workflow for demo without 20 clicks |

### 4.10 Approvals

| # | Check | Pass criteria |
|---|-------|---------------|
| AP1 | Approver role | Warehouse/Procurement (as designed) can approve pending items |
| AP2 | Non-approver | Action hidden; service denies |
| AP3 | Audit | Approve/reject writes audit with actor + entity |
| AP4 | Notification | Requester/ops notification created on decision |

### 4.11 Validation

| # | Check | Pass criteria |
|---|-------|---------------|
| V1 | Required fields | Marked + message |
| V2 | GSTIN / email formats | Invalid patterns blocked where schema defines |
| V3 | Qty > 0 | Zero/negative rejected on movements |
| V4 | Date order | `expectedDate` / expiry rules enforced when specified |
| V5 | Unique SKU / serial | Duplicate rejected with clear error |

### 4.12 Filters, Search, Pagination

| # | Check | Pass criteria |
|---|-------|---------------|
| F1 | Text filter | Narrows list without crash |
| F2 | Status filter | Correct subset |
| F3 | Pagination | Page size 10–25; next/prev; total count sane |
| F4 | Sort | Column sort stable |
| F5 | Global search | Finds SKU, PO, SO, Transfer, Customer, Supplier |
| F6 | Command palette | Ctrl/⌘K navigates to module/entity |

### 4.13 Exports

| # | Check | Pass criteria |
|---|-------|---------------|
| E1 | CSV download | File downloads; opens with expected headers |
| E2 | XLSX download | Valid workbook |
| E3 | PDF summary | Generates without console error |
| E4 | Filtered export | Export respects active filters (if specified) |
| E5 | Audit on export | Export event logged for Auditor visibility |

### 4.14 Responsive Layout

| # | Check | Pass criteria |
|---|-------|---------------|
| RP1 | Desktop shell | Sidebar + dense tables usable |
| RP2 | Tablet | Collapsible sidebar; tables horizontal scroll OK |
| RP3 | Mobile | Primary flows reachable; no clipped primary CTA |
| RP4 | Landing | Hero/brand readable; CTAs tappable |

### 4.15 Theme

| # | Check | Pass criteria |
|---|-------|---------------|
| TH1 | Toggle | Light ↔ dark updates shell + page |
| TH2 | Persistence | Survives refresh |
| TH3 | Contrast | Status badges readable; focus ring visible |
| TH4 | Charts | Recharts readable in both themes |
| TH5 | No purple drift | Brand stays Navy/Blue/Emerald |

### 4.16 Demo Reset

| # | Check | Pass criteria |
|---|-------|---------------|
| D1 | Reset control | Settings → Demo → Reset (Admin) |
| D2 | Confirm dialog | Requires explicit confirm |
| D3 | Reseed | Data returns to seedVersion baseline |
| D4 | Mutations wiped | Prior CRUD creations gone |
| D5 | Audit note | `DEMO_RESET` (or equivalent) recorded after seed |
| D6 | Post-reset login | App usable; optional re-login to Admin |

---

## 5. Automated Tests — Vitest

### 5.1 Scope (required)

Test **pure business logic** and service helpers with mocked/in-memory stores—not full React trees (except light hook tests if cheap).

| Area | Examples |
|------|----------|
| Stock available | `calculateAvailable(balance, policy)` |
| Status transitions | `canTransition(po, 'approved', role)` / next-state tables |
| Valuation | FIFO layer consumption; WAC (weighted average cost) simulations |
| Permissions | `can(role, module, verb)` matrix cases |
| Money/tax helpers | GST line totals; INR rounding rules used in UI |
| Import row schema | Zod accept/reject fixtures |

### 5.2 Suggested file layout

```text
src/
  lib/
    valuation/__tests__/fifo.test.ts
    valuation/__tests__/wac.test.ts
    rbac/__tests__/permissions.test.ts
    services/__tests__/inventoryService.available.test.ts
    services/__tests__/procurementService.transitions.test.ts
    services/__tests__/transferService.transitions.test.ts
    services/__tests__/salesService.transitions.test.ts
```

### 5.3 Example cases (must-write)

**Stock available**

- Given onHand 100, reserved 20 → available 80 (default policy).
- Given quarantine 5 with policy including quarantine → available 75.
- Shipping 81 when available 80 → rejected.

**Status transitions**

- PO Draft → Submitted allowed; Draft → Received rejected.
- Terminal Cancelled/Closed rejects further ops transitions.
- Role without Approve cannot move PendingApproval → Approved.

**FIFO**

- Two layers (qty 10 @ ₹100, qty 10 @ ₹120); issue 15 → COGS 10×100 + 5×120; remaining layer qty 5 @ 120.

**WAC**

- Start 10 @ ₹100; receive 10 @ ₹120 → WAC ₹110; issue 5 → inventory value 5 × 110.

**Permissions**

- Auditor × products × `delete` → false.
- Super Admin × settings × `manage` → true.
- Staff × users × `view` → false (per matrix).

### 5.4 Scripts

| Script | Purpose |
|--------|---------|
| `pnpm test` / `npm test` | Vitest watch/CI |
| `pnpm test:run` | CI single run |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm lint` | ESLint |

**CI gate (recommended):** typecheck + lint + vitest must pass before merge.

---

## 6. Optional Playwright Smoke (Later)

Defer until modules stabilize (Roadmap Phase M or post-M).

| Smoke ID | Flow |
|----------|------|
| PW1 | Landing loads; CTA visible |
| PW2 | Admin login + OTP → dashboard KPI |
| PW3 | Create product → visible in list |
| PW4 | PO receive path updates inventory (seeded PO) |
| PW5 | Auditor cannot see Create on products |
| PW6 | Theme toggle switches `dark` class |
| PW7 | Export CSV download event |

Store traces on failure; run against `vite preview`.

---

## 7. Definition of Done — Module

A module is **Done** when all apply:

1. **Routes** registered, lazy-loaded, linked from nav (if role allows).
2. **Seed data** exercises list, detail, and ≥1 non-trivial status (if workflow module).
3. **RBAC** wired: sidebar, route guard, mutated actions.
4. **CRUD or workflow** matches [04 — Modules](./04-modules-and-feature-breakdown.md) Must items.
5. **Validation** via Zod + RHF; error states visible.
6. **Empty / loading / error** patterns present.
7. **Audit** entries for create/update/status/approve (as applicable).
8. **Notifications** for threshold or approval events (as applicable).
9. **Persist** verified with refresh test.
10. **Responsive** usable at 390 / 768 / 1440.
11. **Theme** parity light/dark.
12. **No console/TS errors** on happy path.
13. **Docs/status:** `DEVELOPMENT_STATUS.md` updated for the module.
14. **Vitest** added for any new pure transition/calc introduced by the module.

---

## 8. Definition of Done — Release Candidate

- [ ] All 18 modules Done (§7)
- [ ] Manual checklists §4 completed (or waivers documented)
- [ ] Vitest suite green; coverage focused on calc/transitions/RBAC
- [ ] Typecheck + lint clean
- [ ] Demo reset verified
- [ ] Acceptance criteria in [19](./19-acceptance-criteria.md) signed off
- [ ] README lists demo credentials and frontend-only disclaimer

---

## 9. Bug Triage Severity

| Severity | Example | Gate |
|----------|---------|------|
| S0 Blocker | Login broken; data loss on refresh; Auditor can delete | Must fix before demo |
| S1 Critical | Wrong stock after GRN; illegal status jump | Must fix before demo |
| S2 Major | Filter broken; export fails; theme half-broken | Fix before portfolio publish |
| S3 Minor | Padding; copy typo | Batch polish |
| S4 Polish | Animation tweak | Optional |

---

## 10. Regression Hotspots

Always retest after changes in:

- `lib/services/*` orchestration
- Inventory ledger / available calc
- Persist `partialize` / migrations
- RBAC matrix
- Seed fixtures / `demoService.resetAll`
- Route guards

---

## 11. Related Documents

| Doc | Use |
|-----|-----|
| [03 — FRs](./03-functional-requirements.md) | Requirement IDs |
| [05 — RBAC](./05-user-roles-and-permissions.md) | Permission expectations |
| [07 — Flows](./07-user-flows-and-workflows.md) | Transition tables |
| [09 — Zustand](./09-zustand-state-management.md) | Persist/reset behavior |
| [18 — Roadmap](./18-development-roadmap.md) | When QA runs |
| [19 — Acceptance](./19-acceptance-criteria.md) | Final sign-off |

---

## 12. Document Control

| Version | Date | Notes |
|---------|------|-------|
| 1.0 | 2026-03-15 | Initial QA & testing plan |
