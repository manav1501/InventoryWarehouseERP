# 16 — Technical Architecture

**Product:** STOCKFLOW ERP  
**Tagline:** Intelligent Inventory. Seamless Operations.  
**Document:** 16 — Technical Architecture  
**Version:** 1.0  
**Status:** Implementation-ready  
**Scope:** Frontend-only portfolio ERP (no backend, no real API, no database)

---

## 1. Purpose

This document is the **implementation blueprint** for STOCKFLOW’s client architecture: folder layout, dependency graph, routing, domain services, Zustand orchestration, import/export pipelines, theming, code-splitting, and performance. It complements [09 — Zustand State Management](./09-zustand-state-management.md), [06 — Information Architecture](./06-information-architecture.md), and [10 — UI/UX Design System](./10-ui-ux-design-system.md).

**Hard constraint:** All truth lives in the browser (Zustand + `persist` → `localStorage`). There is **no** REST/GraphQL server, message bus, or multi-user sync.

---

## 2. Technology Stack

| Layer | Choice | Role |
|-------|--------|------|
| Language | TypeScript (strict) | Domain types, schemas, services |
| UI | React 18+ | Component tree |
| Build | Vite | Dev server, bundling, code-split |
| Styling | Tailwind CSS + CSS variables | Design tokens, light/dark |
| Components | shadcn/ui (Radix primitives) | Accessible building blocks |
| State | Zustand + `persist` | Domain + session persistence |
| Routing | React Router | Public + `/app` shell routes |
| Forms | React Hook Form + Zod | Validation, typed forms |
| Tables | TanStack Table | Dense enterprise lists |
| Charts | Recharts | Dashboard & report visuals |
| Motion | Framer Motion | Shell/page transitions (reduced-motion aware) |
| Icons | Lucide React | Consistent iconography |
| Toasts | Sonner | Non-blocking feedback |
| Dates | date-fns | Formatting / relative times (`en-IN`) |
| QR | react-qr-code | Label / barcode module |
| PDF | jsPDF | Client-side report PDF |
| Spreadsheet | xlsx (SheetJS) | Excel/CSV-style exports |

---

## 3. Canonical Folder Structure

Create the repository application tree **exactly** as follows (files within folders may grow; top-level layout is fixed):

```text
src/
├── app/                          # App providers, root layout, bootstrap
│   ├── App.tsx
│   ├── providers.tsx             # Theme, Toaster, Router, Query-less context
│   └── bootstrap.ts              # Hydration gate, seed version check
├── assets/                       # Static images, logos, fonts (if self-hosted)
├── components/
│   ├── common/                   # EmptyState, PageHeader, StatusBadge, Money, etc.
│   ├── layout/                   # AppShell, Sidebar, Topbar, Breadcrumbs, AuthLayout
│   ├── forms/                    # FormField, RHF wrappers, Combobox, DateField
│   ├── tables/                   # DataTable, ColumnHeader, Pagination, RowActions
│   ├── charts/                   # ChartCard, KPI spark wrappers over Recharts
│   ├── dialogs/                  # ConfirmDialog, FormDialog, DemoResetDialog
│   └── dashboard/                # KPI tiles, activity feed widgets
├── modules/
│   ├── dashboard/
│   ├── products/
│   ├── inventory/
│   ├── warehouses/
│   ├── transfers/
│   ├── procurement/
│   ├── suppliers/
│   ├── sales/
│   ├── customers/
│   ├── returns/
│   ├── barcode/
│   ├── batch-serial/
│   ├── finance/
│   ├── reports/
│   ├── notifications/
│   ├── users/
│   ├── audit/
│   └── settings/
├── stores/                       # Zustand stores (one file / domain)
├── hooks/                        # usePermission, useHydrated, useDebouncedSearch, …
├── lib/
│   ├── id.ts
│   ├── money.ts                  # INR formatting
│   ├── dates.ts
│   ├── rbac.ts                   # Permission helpers
│   ├── cn.ts                     # className merge
│   ├── services/                 # Domain services (orchestration)
│   ├── export/                   # CSV / XLSX / PDF helpers
│   ├── import/                   # Parse + validate import pipelines
│   └── valuation/                # FIFO / WAC simulation pure functions
├── types/                        # Shared entity & DTO types
├── schemas/                      # Zod schemas (forms + import rows)
├── config/                       # App constants, nav config, feature flags
├── routes/                       # Route objects, guards, lazy loaders
├── seed/                         # Deterministic demo fixtures + seed runner
└── styles/                       # globals.css, tokens, theme variants
```

### 3.1 Module folder convention

Each `modules/<name>/` package should follow:

```text
modules/products/
├── pages/                # Route-level pages (list, detail, form)
├── components/           # Module-private UI
├── hooks/                # Optional module hooks
└── index.ts              # Public exports for routes only
```

**Rule:** Modules import from `components/*`, `lib/*`, `stores`, `hooks`, `types`, `schemas`. Modules **do not** import other modules’ private files—cross-module work goes through `lib/services/*`.

### 3.2 Supporting root files (outside `src/`)

```text
/
├── docs/                 # Product & technical documentation
├── public/               # favicon, og image, robots
├── index.html
├── package.json
├── vite.config.ts
├── tsconfig.json
├── tailwind.config.ts
├── components.json       # shadcn
├── DEVELOPMENT_STATUS.md # Living progress for context resets
└── README.md
```

---

## 4. High-Level Dependency Graph

```text
┌─────────────────────────────────────────────────────────────────┐
│                         Browser (SPA)                            │
│  index.html → Vite bundle → React root                           │
└─────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────┐
│ app/providers  (Theme · Sonner · Router · Hydration gate)        │
└─────────────────────────────────────────────────────────────────┘
                                  │
          ┌───────────────────────┼───────────────────────┐
          ▼                       ▼                       ▼
   routes/* (lazy)         components/layout          stores/* (persist)
          │                       │                       ▲
          ▼                       ▼                       │
   modules/*/pages  ──►  hooks + components/*  ──►  lib/services/*
                                                          │
                              ┌───────────────────────────┼──────────┐
                              ▼                           ▼          ▼
                         schemas/Zod                  lib/valuation  seed/
                              │                           │
                              ▼                           ▼
                         types/*                     lib/export|import
```

### 4.1 Allowed dependency directions

| From | May depend on |
|------|----------------|
| `modules/*` | `components`, `hooks`, `lib`, `stores` (read), `types`, `schemas`, `config` |
| `components/*` | `lib` (cn, money), `hooks`, `types`, UI primitives — **not** services with side effects except via callbacks |
| `lib/services/*` | `stores`, `schemas`, `types`, `lib/valuation`, `lib/rbac`, `seed` (demo only) |
| `stores/*` | `types`, `lib/id` — **not** React, **not** other UI |
| `routes/*` | `modules` (lazy), `lib/rbac`, `config` |
| `seed/*` | `types` only (pure data) |

### 4.2 Forbidden edges

- UI event handlers calling multiple stores for one business transaction.
- Modules importing sibling modules’ pages/components.
- Persisting passwords, OTP input, or toast queues.
- Network clients (`fetch` to product APIs) in v1 — **none**.

---

## 5. Application Bootstrap

1. **Vite entry** mounts `<App />` inside `app/providers.tsx`.
2. **Providers** order: `ThemeProvider` → `Toaster` → `BrowserRouter` → hydration-aware shell.
3. **Hydration gate:** wait until critical stores (`auth`, `settings`, inventory/products masters) report `persist.hasHydrated()`.
4. **Seed version check:** if `settings.seedVersion !== SEED_VERSION`, prompt or auto-migrate / offer **Reset demo**.
5. **Route resolve:** public vs `/app/*` with auth + MFA + RBAC guards.

```text
Cold start
  → rehydrate localStorage
  → if no seed / version mismatch → seedService.ensureSeeded()
  → resolve session (anonymous | mfa | authenticated)
  → render route
```

---

## 6. Routing Architecture

### 6.1 Route layers

| Layer | Path prefix | Layout | Guards |
|-------|-------------|--------|--------|
| Public marketing | `/` | Minimal chrome | None |
| Auth flows | `/login`, `/demo`, `/2fa`, … | AuthLayout | Redirect if already fully authenticated |
| App shell | `/app/*` | AppShell (sidebar + topbar) | Session + MFA verified |
| Error | `/access-denied`, `/session-expired`, `*` | Minimal | Soft |

### 6.2 Guard pipeline (order matters)

```text
1. Hydrated?
2. Authenticated session?        → else /login (preserve returnTo)
3. MFA verified (if required)?   → else /2fa
4. Route permission (module.view)? → else /access-denied
5. Action-level checks in page (create/edit/approve) via hooks
```

### 6.3 Code organization

- `routes/public.tsx` — landing, login, demo, 2FA, forgot/reset.
- `routes/app.tsx` — nested `/app` children, each `lazy(() => import('…'))`.
- `routes/guards.tsx` — `RequireAuth`, `RequireMfa`, `RequirePermission`.
- `config/navigation.ts` — sidebar tree with `moduleKey` + required permission.

Deep links use entity IDs from seed (stable UUIDs/cuids) so demos can bookmark `/app/procurement/orders/:id`.

### 6.4 Lazy loading map (recommended)

| Chunk | Routes |
|-------|--------|
| `chunk-landing` | `/` |
| `chunk-auth` | login, demo, 2FA, password flows |
| `chunk-shell` | AppShell layout (eager after login) |
| `chunk-dashboard` | Overview |
| `chunk-masters` | products, suppliers, customers, warehouses |
| `chunk-ops` | inventory, transfers, barcode, batch-serial |
| `chunk-procure-sales` | procurement, sales, returns |
| `chunk-finance-reports` | finance, reports |
| `chunk-admin` | users, audit, settings, notifications |

Use `React.lazy` + `<Suspense fallback={<PageSkeleton />}>` per route group.

---

## 7. Domain Services Layer

UI **must** call services for multi-entity mutations. Services own business rules, RBAC verb checks, audit append, and notifications.

| Service | Path | Responsibility |
|---------|------|----------------|
| `authService` | `lib/services/authService.ts` | Demo login, MFA verify, logout, session expiry |
| `productService` | `lib/services/productService.ts` | SKU CRUD, category/brand/UoM |
| `inventoryService` | `lib/services/inventoryService.ts` | Adjustments, cycle counts, available qty |
| `warehouseService` | `lib/services/warehouseService.ts` | Warehouses, zones, bins |
| `transferService` | `lib/services/transferService.ts` | Transfer status machine + stock moves |
| `procurementService` | `lib/services/procurementService.ts` | PR/PO lifecycle, GRN/receive |
| `salesService` | `lib/services/salesService.ts` | SO lifecycle, reserve, ship |
| `returnsService` | `lib/services/returnsService.ts` | RMA dispositions → stock |
| `financeService` | `lib/services/financeService.ts` | Valuation method, GST summaries |
| `reportService` | `lib/services/reportService.ts` | Aggregations + export orchestration |
| `notificationService` | `lib/services/notificationService.ts` | Create/read/dismiss alerts |
| `userService` | `lib/services/userService.ts` | Demo user/role assignment |
| `auditService` | `lib/services/auditService.ts` | Append + query helpers |
| `settingsService` | `lib/services/settingsService.ts` | Org, tax, theme, policies |
| `demoService` | `lib/services/demoService.ts` | Full reset + reseed |
| `searchService` | `lib/services/searchService.ts` | Global search / command palette index |
| `importService` | `lib/services/importService.ts` | Validate + apply imports |
| `exportService` | `lib/services/exportService.ts` | CSV / XLSX / PDF generation |

### 7.1 Service contract pattern

```ts
// Conceptual — not application source
type ServiceResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: string; message: string; fieldErrors?: Record<string, string> } }

// Every mutating service method:
// 1. Check permission (role × module × verb)
// 2. Validate with Zod
// 3. Build patches / run pure calculators
// 4. Commit store updates in fixed order
// 5. Append audit + optional notification
// 6. Return Result
```

### 7.2 Transactional orchestration (no backend)

Preferred commit strategy:

1. Snapshot affected slices **or** compute full next patches.
2. Validate invariants (e.g., available ≥ ship qty; serial uniqueness).
3. Commit stores in a **documented fixed order** (example for GRN):  
   `procurementStore` → `inventoryStore` → `batchStore`/`serialStore` → `financeStore` → `notificationStore` → `auditStore`.
4. On failure before commit: return error. After partial commit: restore snapshots and toast.

---

## 8. Store Orchestration

### 8.1 Store catalog (aligned with doc 09)

| Store | Persist key | Notes |
|-------|-------------|-------|
| `authStore` | `stockflow:auth` | Session only; no secrets |
| `userStore` | `stockflow:users` | Demo users/roles |
| `productStore` | `stockflow:products` | SKUs, categories, brands, UoM |
| `inventoryStore` | `stockflow:inventory` | Balances, ledger, adjustments |
| `warehouseStore` | `stockflow:warehouses` | Locations topology |
| `transferStore` | `stockflow:transfers` | Transfer documents |
| `procurementStore` | `stockflow:procurement` | PR/PO/receipts |
| `supplierStore` | `stockflow:suppliers` | Suppliers |
| `salesStore` | `stockflow:sales` | Sales orders / shipments |
| `customerStore` | `stockflow:customers` | Customers |
| `returnsStore` | `stockflow:returns` | Returns |
| `batchStore` / `serialStore` | `stockflow:batch` / `serial` | Lot & serial |
| `financeStore` | `stockflow:finance` | Valuation prefs, layers |
| `reportCacheStore` (optional) | none or short | Ephemeral aggregates |
| `notificationStore` | `stockflow:notifications` | Capped list |
| `auditStore` | `stockflow:audit` | Capped append-only |
| `settingsStore` | `stockflow:settings` | Org, theme, seedVersion |
| `uiStore` | partial | Sidebar, table prefs; **not** toasts |

### 8.2 Read path vs write path

```text
Read:  Component → selector(s) from one or more stores → render
Write: Component → service method → store actions → persist → selectors update UI
```

### 8.3 Derived quantities

Compute in pure functions / selectors—never duplicate as writable fields:

- `available = onHand − reserved − quarantine` (policy-dependent)
- Low stock: `onHand <= reorderLevel`
- PO open qty, SO fulfillable qty
- FIFO/WAC valuation totals

---

## 9. Import / Export Pipelines

### 9.1 Export pipeline

```text
UI (Reports / list Export menu)
  → reportService or exportService
  → select rows (filtered dataset or full store slice)
  → map to DTO columns (INR strings, ISO dates)
  → lib/export/{csv,xlsx,pdf}.ts
  → trigger browser download (Blob + object URL)
  → auditService.append({ action: 'EXPORT', … })
  → sonner toast success
```

| Format | Library | Typical use |
|--------|---------|-------------|
| CSV | Custom / xlsx sheet | Lists, audit, valuation |
| XLSX | `xlsx` | Multi-sheet finance packs |
| PDF | `jsPDF` | Printable summary / invoice stub |
| JSON | Native | Debug / portfolio dump (Admin) |

### 9.2 Import pipeline

```text
UI file picker
  → read ArrayBuffer / text
  → parse (CSV/XLSX)
  → Zod row schema (schemas/import/*.ts)
  → dry-run report (valid / invalid row counts)
  → user confirms
  → importService.apply(rows)  // services + stores
  → audit + toast
```

**v1 import scope (recommended):** products, suppliers, customers (masters). Document ops (PO/SO) remain UI-driven to protect status machines.

### 9.3 Barcode / QR

- **Generate:** `react-qr-code` from SKU / location / transfer ID payload.
- **Lookup:** parse manual/camera input string → `searchService` / product+inventory resolve.
- No hardware middleware in v1.

---

## 10. Theming Architecture

| Concern | Implementation |
|---------|----------------|
| Tokens | CSS variables in `styles/` (Deep Navy, Electric Blue, Emerald, Amber, Rose, slate surfaces) |
| Tailwind | Map colors to CSS vars; avoid hard-coded hex in modules |
| Mode | `settingsStore.theme`: `light` \| `dark` \| `system` |
| Apply | `document.documentElement.classList` toggle `dark` |
| Persist | Via settings persist |
| Components | shadcn themes aligned to STOCKFLOW tokens ([10 — Design System](./10-ui-ux-design-system.md)) |
| Charts | Recharts colors from CSS var readers / theme-aware palette helper |
| Motion | Framer Motion variants; disable when `prefers-reduced-motion` |

**Brand rule:** Navy–Blue–Emerald axis only; no purple-gradient SaaS defaults.

---

## 11. Code-Splitting Strategy

### 11.1 Goals

- Fast landing & login first paint.
- Defer heavy modules (reports PDF/xlsx, Recharts-heavy finance) until navigated.
- Keep shell chunk lean.

### 11.2 Techniques

| Technique | Where |
|-----------|--------|
| Route-level `React.lazy` | All `/app/*` module pages |
| Vendor split (Vite) | Let Rollup split `recharts`, `xlsx`, `jspdf` automatically; avoid eager importing export libs from shell |
| Dynamic `import()` | Export buttons: `const { exportXlsx } = await import('@/lib/export/xlsx')` |
| Seed split | Seed data in dedicated chunk loaded by `demoService` / bootstrap only |
| Icon hygiene | Prefer per-icon Lucide imports; avoid barrel mega-imports in hot paths |

### 11.3 Suspense UX

- Route fallback: skeleton matching page chrome (title + table shimmer).
- Never blank white flash inside shell; keep sidebar mounted.

---

## 12. Performance Notes (Frontend-Only)

| Topic | Guidance |
|-------|----------|
| Lists | TanStack Table + pagination (10–25); optional virtualization if seed grows large |
| Selectors | Narrow subscriptions; avoid selecting entire store in hot lists |
| Charts | Aggregate once in selectors / `reportService`; feed Recharts plain arrays |
| Persist | `partialize` aggressively; cap audit (e.g. 5k) and notifications |
| Ledger growth | Append-only with demo reset; optional prune oldest beyond cap |
| Rehydrate | Show shell skeleton until hydration; don’t flash empty “no data” then fill |
| Forms | RHF mode `onBlur`/`onSubmit` to reduce re-renders |
| Motion | Animate layout chrome sparingly; skip on reduced motion |
| Main thread | Heavy XLSX/PDF on demand; consider `requestIdleCallback` for search index rebuild after reset |

### 12.1 localStorage quota

- Monitor approximate payload size in Settings → Demo (Admin).
- Mitigation: caps + **Reset demo data**.
- Corrupt JSON: catch parse errors → force reseed path.

---

## 13. Security Model (Demo)

| Control | Behavior |
|---------|----------|
| Auth | Seeded users + shared password `Demo@123` |
| 2FA | Fixed OTP `123456` when MFA enabled on user |
| RBAC | Typed matrix ([05 — Roles](./05-user-roles-and-permissions.md)); enforce sidebar, route, button |
| Auditor | Read-only verbs only |
| Secrets | Never persist OTP or plaintext passwords beyond demo hash if used |
| XSS | React escaping; sanitize any future `dangerouslySetInnerHTML` (avoid) |
| Export | Client-side only; no server exfiltration |

This is **portfolio security theater**—clearly labeled on landing/login—not production IAM.

---

## 14. Cross-Cutting Concerns

| Concern | Location |
|---------|----------|
| IDs | `lib/id.ts` (cuid/uuid) |
| Money | `lib/money.ts` → `en-IN`, ₹ |
| Dates | `lib/dates.ts` + date-fns |
| Permissions | `lib/rbac.ts` + `hooks/usePermission.ts` |
| Status machines | Pure transition tables in `lib/services/*` or `lib/workflows/*` |
| Toasts | Sonner from services/UI after `Result` |
| Confirmations | `components/dialogs/ConfirmDialog` for destructive / irreversible transitions |
| Command palette | Shell + `searchService` |
| Global search | Same index as palette |

---

## 15. No-Backend Decision Record

| Decision | Rationale |
|----------|-----------|
| Zustand + persist as system of record | Zero infra demos; instant shareability |
| Domain services instead of API clients | Same boundaries a future API would have |
| Seed fixtures | Deterministic walkthroughs |
| Client exports | Reports still feel “real” |
| Simulated approvals | Status + RBAC only |

**Implication for future backend:** Services become API adapters; stores become caches; seed becomes server fixtures. Folder boundaries are chosen so that migration is mostly `lib/services` internals.

---

## 16. Implementation Checklist (Architecture)

- [ ] Folder tree matches §3 exactly at top level
- [ ] Every multi-store mutation goes through a service
- [ ] Routes lazy-load by module group
- [ ] Theme tokens only via CSS variables
- [ ] Export/import use shared pipelines
- [ ] Hydration gate before empty-state messaging
- [ ] `DEVELOPMENT_STATUS.md` updated when architecture milestones land
- [ ] No `fetch` to product backends in application code

---

## 17. Related Documents

| Doc | Relationship |
|-----|----------------|
| [01 — Overview](./01-project-overview.md) | Vision & constraints |
| [06 — IA](./06-information-architecture.md) | URLs & nav |
| [08 — Data Model](./08-database-and-data-model.md) | Entity shapes |
| [09 — Zustand](./09-zustand-state-management.md) | Store details |
| [10 — Design System](./10-ui-ux-design-system.md) | Visual tokens |
| [17 — QA](./17-testing-and-quality-assurance.md) | Verification |
| [18 — Roadmap](./18-development-roadmap.md) | Build phases |

---

## 18. Document Control

| Version | Date | Notes |
|---------|------|-------|
| 1.0 | 2026-03-15 | Initial implementation-ready technical architecture |
