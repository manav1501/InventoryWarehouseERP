# STOCKFLOW ERP — Product Requirements Document (PRD)

| Attribute | Value |
|-----------|-------|
| **Product** | STOCKFLOW ERP |
| **Tagline** | Intelligent Inventory. Seamless Operations. |
| **Document** | 02 — Product Requirements Document |
| **Version** | 1.0 |
| **Status** | Implementation-ready |
| **Related** | Overview · FRs · Modules · RBAC |

---

## 1. Executive Summary

STOCKFLOW ERP is a **frontend-only** Inventory & Warehouse Management ERP portfolio application. It delivers eighteen operational modules, nine demo roles with RBAC, GST/INR-aware finance views, and persisted client-side state (Zustand + persist). The PRD defines *what* must ship for a credible enterprise demo—not a production multi-tenant SaaS backend.

**Primary demo credentials**

| Item | Value |
|------|-------|
| Password (all roles) | `Demo@123` |
| OTP (2FA step) | `123456` |

---

## 2. Stakeholders

| Stakeholder | Interest | Influence |
|-------------|----------|-----------|
| Product owner / portfolio author | Scope, polish, narrative | High |
| Enterprise demo viewers | Workflow realism, GST/INR | High |
| Hiring managers / technical reviewers | Architecture, RBAC, UX | High |
| Investors / product peers | Differentiation vs. toy demos | Medium |
| End-user personas (simulated) | Role-appropriate tasks | Medium (via seed UX) |

---

## 3. Personas

### 3.1 Priya — Super Admin

- **Goal:** Configure org defaults, manage users/roles, reset demo, oversee all modules.  
- **Pain:** Fragmented admin consoles; unclear permission boundaries.  
- **STOCKFLOW:** Full access; Settings + Users + Audit + seed reset.

### 3.2 Arjun — Warehouse Manager

- **Goal:** Keep warehouses accurate; approve transfers; oversee receiving/picking.  
- **Pain:** Blind spots across locations; transfer discrepancies.  
- **STOCKFLOW:** Warehouse, Inventory, Transfers, Barcode, Batch/Serial, limited Ops views.

### 3.3 Meera — Inventory Manager

- **Goal:** Stock accuracy, reorder visibility, batch/serial integrity.  
- **Pain:** Stockouts and overstock; weak lot tracking.  
- **STOCKFLOW:** Inventory, Products, Batch/Serial, low-stock alerts, valuation inputs.

### 3.4 Kabir — Procurement Manager

- **Goal:** Source from suppliers; drive PO lifecycle to receipt.  
- **Pain:** Approval bottlenecks; supplier performance opacity.  
- **STOCKFLOW:** Procurement, Suppliers, related inventory receive signals.

### 3.5 Ananya — Sales Manager

- **Goal:** Convert demand to fulfilled orders; manage customers.  
- **Pain:** Overselling; unclear reservation/ship status.  
- **STOCKFLOW:** Sales Orders, Customers, Returns handoff, stock reservation states.

### 3.6 Rohan — Finance Manager

- **Goal:** Inventory valuation, GST-aware totals, exportable finance reports.  
- **Pain:** Valuation mismatch vs. ops reality.  
- **STOCKFLOW:** Valuation & Finance, Reports exports, read on PO/SO money fields.

### 3.7 Sneha — Operations Manager

- **Goal:** Cross-functional flow health (procure → warehouse → sales).  
- **Pain:** Siloed KPIs.  
- **STOCKFLOW:** Broad operational view; dashboard; transfers; notifications.

### 3.8 Vikram — Auditor

- **Goal:** Trace who changed what; export audit evidence.  
- **Pain:** Missing immutable history.  
- **STOCKFLOW:** Read-only modules + Audit Logs + report export (no mutating verbs).

### 3.9 Imran — Warehouse Staff

- **Goal:** Execute pick/pack/receive/scan tasks assigned on floor.  
- **Pain:** Too many admin screens; risk of destructive edits.  
- **STOCKFLOW:** Restricted operational actions; no Settings/Users; limited Create/Edit.

---

## 4. User Stories by Role

### Super Admin

| ID | Story | Priority |
|----|-------|----------|
| US-SA-01 | As Super Admin, I can log in with demo credentials and complete 2FA with OTP `123456` so I can access the shell. | Must |
| US-SA-02 | As Super Admin, I can view and manage all users/roles so demos can switch perspectives. | Must |
| US-SA-03 | As Super Admin, I can reset seed data so a broken demo returns to a known state. | Must |
| US-SA-04 | As Super Admin, I can change org settings (currency INR, tax defaults, theme) so the demo reflects Indian context. | Must |
| US-SA-05 | As Super Admin, I can access every module and every permission verb for walkthroughs. | Must |

### Warehouse Manager

| ID | Story | Priority |
|----|-------|----------|
| US-WM-01 | As Warehouse Manager, I can CRUD warehouses/zones/bins so location master data is ready. | Must |
| US-WM-02 | As Warehouse Manager, I can approve/reject stock transfers so movement is controlled. | Must |
| US-WM-03 | As Warehouse Manager, I can monitor inbound receiving and discrepancies. | Must |
| US-WM-04 | As Warehouse Manager, I can use barcode/QR tools to look up SKUs and locations. | Should |

### Inventory Manager

| ID | Story | Priority |
|----|-------|----------|
| US-IM-01 | As Inventory Manager, I can adjust stock with reason codes and see audit entries. | Must |
| US-IM-02 | As Inventory Manager, I can manage products/SKUs including GST/HSN-style fields. | Must |
| US-IM-03 | As Inventory Manager, I can track batch/serial and expiry-related flags. | Must |
| US-IM-04 | As Inventory Manager, I receive low-stock and expiry notifications. | Should |

### Procurement Manager

| ID | Story | Priority |
|----|-------|----------|
| US-PM-01 | As Procurement Manager, I can create POs and move them through Draft → … → Closed. | Must |
| US-PM-02 | As Procurement Manager, I can manage suppliers and link them to POs. | Must |
| US-PM-03 | As Procurement Manager, I can record partial receipts against ordered lines. | Must |
| US-PM-04 | As Procurement Manager, I can reject/cancel POs with confirmation. | Must |

### Sales Manager

| ID | Story | Priority |
|----|-------|----------|
| US-SM-01 | As Sales Manager, I can create SOs and progress Draft → … → Closed. | Must |
| US-SM-02 | As Sales Manager, I can manage customers and credit/basic profile fields. | Must |
| US-SM-03 | As Sales Manager, I can initiate returns against delivered orders. | Must |
| US-SM-04 | As Sales Manager, I can see reservation/picking status without overselling demo stock. | Should |

### Finance Manager

| ID | Story | Priority |
|----|-------|----------|
| US-FM-01 | As Finance Manager, I can view inventory valuation (e.g., FIFO/weighted average display modes). | Must |
| US-FM-02 | As Finance Manager, I can see GST-aware totals on PO/SO finance summaries. | Must |
| US-FM-03 | As Finance Manager, I can export valuation and sales/purchase summary reports. | Must |
| US-FM-04 | As Finance Manager, I cannot delete operational masters unless granted (default: no Delete on ops). | Should |

### Operations Manager

| ID | Story | Priority |
|----|-------|----------|
| US-OM-01 | As Operations Manager, I can use the Executive Dashboard for cross-module KPIs. | Must |
| US-OM-02 | As Operations Manager, I can intervene on transfers and order bottlenecks. | Should |
| US-OM-03 | As Operations Manager, I can triage notifications across procure/warehouse/sales. | Should |

### Auditor

| ID | Story | Priority |
|----|-------|----------|
| US-AU-01 | As Auditor, I can view modules in read-only mode. | Must |
| US-AU-02 | As Auditor, I can filter/export audit logs by actor, entity, date. | Must |
| US-AU-03 | As Auditor, I cannot Create/Edit/Delete/Approve/Manage Settings. | Must |

### Warehouse Staff

| ID | Story | Priority |
|----|-------|----------|
| US-WS-01 | As Staff, I can update allowed operational statuses (e.g., picking, packing, receive confirm). | Must |
| US-WS-02 | As Staff, I can scan/lookup barcode/QR for assigned tasks. | Should |
| US-WS-03 | As Staff, I cannot access Users, Settings, or destructive master deletes. | Must |

---

## 5. Functional Epic List

| Epic ID | Epic | Modules touched |
|---------|------|-----------------|
| E-01 | Marketing landing & brand shell | Landing, Theme |
| E-02 | Demo auth + 2FA OTP gate | Auth |
| E-03 | RBAC (sidebar, routes, buttons) | All |
| E-04 | Executive Dashboard KPIs | Dashboard, Notifications |
| E-05 | Product & SKU master | Products |
| E-06 | Inventory balances & adjustments | Inventory, Audit |
| E-07 | Warehouse topology | Warehouse |
| E-08 | Stock transfer workflow | Transfers, Inventory, Notifications |
| E-09 | Procurement / PO workflow | Procurement, Suppliers, Inventory |
| E-10 | Supplier master | Suppliers |
| E-11 | Sales order workflow | Sales, Customers, Inventory |
| E-12 | Customer master | Customers |
| E-13 | Barcode & QR utilities | Barcode, Products, Inventory |
| E-14 | Batch & serial tracking | Batch/Serial, Inventory |
| E-15 | Returns (RMA-style) | Returns, Sales, Inventory |
| E-16 | Valuation & finance views | Finance, Reports |
| E-17 | Reports & client exports | Reports |
| E-18 | Notifications center | Notifications |
| E-19 | User & team admin | Users |
| E-20 | Audit log explorer | Audit |
| E-21 | Settings + seed reset + theme | Settings |
| E-22 | Command palette & global search | Shell |

---

## 6. Non-Functional Requirements

### 6.1 Performance

| ID | Requirement | Target |
|----|-------------|--------|
| NFR-P-01 | Initial interactive shell after login | Feels instant on mid-range laptop; avoid blocking large sync work on main thread where practical |
| NFR-P-02 | List virtualization or pagination | Default page size 10–25; filters apply without full remount thrash |
| NFR-P-03 | Dashboard charts | Render from pre-aggregated selectors; no N+1 feel |
| NFR-P-04 | Persist rehydrate | App usable after rehydrate; show brief loading state if needed |

### 6.2 Accessibility

| ID | Requirement |
|----|-------------|
| NFR-A-01 | Keyboard reachable primary nav, dialogs, forms |
| NFR-A-02 | Visible focus rings (Electric Blue token) |
| NFR-A-03 | Meaningful labels on inputs; errors associated with fields |
| NFR-A-04 | Color not sole status signal (badge text + color) |
| NFR-A-05 | Prefer `prefers-reduced-motion` respect for non-essential motion |

### 6.3 Persistence

| ID | Requirement |
|----|-------------|
| NFR-S-01 | Zustand persist for auth session, entities, settings, theme, notifications |
| NFR-S-02 | Seed version flag; reset overwrites user mutations |
| NFR-S-03 | No silent data loss on refresh for committed CRUD |

### 6.4 UX

| ID | Requirement |
|----|-------------|
| NFR-U-01 | Consistent page chrome: title, breadcrumbs, primary CTA |
| NFR-U-02 | Empty, loading, and error states for every major list |
| NFR-U-03 | Confirmation dialogs for destructive / irreversible status jumps |
| NFR-U-04 | Toast feedback for create/update/approve/export |
| NFR-U-05 | INR formatting via `en-IN`; dates in clear local format |
| NFR-U-06 | Light/dark theme parity for shell + modules |
| NFR-U-07 | Command palette (⌘/Ctrl+K) for navigation and quick actions |
| NFR-U-08 | Global search across key entities (SKU, PO, SO, Transfer, Customer, Supplier) |

---

## 7. Constraints

1. **Frontend-only** — no real API, DB, or message bus.  
2. **Demo auth only** — shared password; fixed OTP.  
3. **Single-browser truth** — no multi-user realtime sync.  
4. **Inspiration ≠ clone** — do not copy proprietary SAP/NetSuite/Dynamics/Odoo assets.  
5. **Indian business defaults** — INR, GST fields; not multi-country tax engine.  
6. **Portfolio scope** — depth over infinite edge cases.  
7. **Tech stack** — React + TypeScript + Vite + Zustand (+ persist).

---

## 8. Assumptions

1. Demo users accept shared credentials for portfolio use.  
2. Seed data includes enough POs/SOs/transfers to exercise every status.  
3. Reviewers will judge workflow clarity and UI craft more than statutory accounting completeness.  
4. “Approve” permissions are simulated via role checks in the client.  
5. Barcode/QR is camera/file/manual-input simulation, not certified scanner middleware.  
6. Valuation methods are illustrative calculations on local cost layers/snapshots.  
7. Browser `localStorage` quota is sufficient for seed + moderate mutations.

---

## 9. Out of Scope

| Item | Notes |
|------|-------|
| Real backend / REST / GraphQL | Explicitly excluded |
| Real authentication providers | No OAuth/SAML/SSO |
| Real OTP / email / SMS | Fixed `123456` only |
| Payment capture / Razorpay etc. | Excluded |
| Statutory GST return filing | Display/calc only |
| Multi-company consolidation | Single org demo |
| Native mobile / offline conflict CRDT | Excluded |
| Hardware printer integrations | Excluded |
| AI demand forecasting ML training | Optional fake insights only if time |
| Real-time multi-tab conflict resolution | Last-write-wins via persist is acceptable |

---

## 10. Acceptance Overview

A release is **demo-acceptable** when:

1. Landing presents STOCKFLOW brand + tagline + CTA to login.  
2. All 9 roles can authenticate with `Demo@123` and OTP `123456`.  
3. Sidebar and routes filter by role; Auditor cannot mutate; Staff is restricted.  
4. All 18 modules are reachable by Super Admin with seeded content.  
5. PO, SO, and Transfer status workflows support documented transitions (+ reject/cancel paths).  
6. Persist + seed reset work.  
7. Theme toggle works; command palette and global search work for core entities.  
8. Reports can export at least CSV (or equivalent) client-side.  
9. Audit log records major create/update/status/approve actions.  
10. Empty/error/confirm patterns exist on primary CRUD screens.

Detailed FR acceptance: see `03-functional-requirements.md`.

---

## 11. Risks & Mitigations

| Risk | Impact | Likelihood | Mitigation |
|------|--------|------------|------------|
| Scope creep beyond frontend demo | High | Medium | Strict non-goals; epic freeze |
| localStorage quota / corrupt persist | Medium | Low | Seed version + reset; defensive parse |
| Permission bugs leaking Edit to Auditor | High | Medium | Central permission map + route/button guards |
| Status machine dead-ends | High | Medium | Explicit transition tables + UI only showing legal next states |
| Unrealistic seed data | Medium | Medium | Indian SKUs, GSTIN-like fields, multi-warehouse fixtures |
| Performance on large lists | Medium | Medium | Pagination + memoized selectors |
| Theme inconsistency | Low | Medium | Design tokens only; no one-off hex in modules |
| Reviewer expects real backend | Medium | High | Landing/docs clearly state frontend-only portfolio |

---

## 12. Demo Account Directory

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

Password: `Demo@123` · OTP: `123456`

---

## 13. Document Control

| Version | Date | Notes |
|---------|------|-------|
| 1.0 | 2026-03-15 | Initial implementation-ready PRD |
