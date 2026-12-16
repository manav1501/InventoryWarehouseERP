# STOCKFLOW ERP — Project Overview

| Attribute | Value |
|-----------|-------|
| **Product** | STOCKFLOW ERP |
| **Tagline** | Intelligent Inventory. Seamless Operations. |
| **Document** | 01 — Project Overview |
| **Version** | 1.0 |
| **Status** | Implementation-ready |
| **Scope** | Frontend-only portfolio / demo ERP |

---

## 1. Vision

STOCKFLOW ERP is a modern, enterprise-grade **Inventory & Warehouse Management** experience that demonstrates how a full-featured WMS/IMS can feel: fast, role-aware, GST/INR-native, and visually polished. It is built as a **frontend-only** React application so stakeholders can explore authentic ERP workflows—procurement, stock, transfers, sales, valuation, and audit—without provisioning servers or databases.

The product vision is to prove that a portfolio ERP can:

- Mirror real operational complexity (batch/serial, multi-warehouse, PO/SO status machines, approvals).
- Feel like a production SaaS product (command palette, global search, dark/light theme, dense data tables, exportable reports).
- Showcase Indian business context (INR currency, GST fields, Indian address/tax patterns) out of the box.
- Serve as a credible talking piece for enterprise clients, hiring managers, and investors evaluating frontend craft and domain modeling.

---

## 2. Problem Statement

Enterprise inventory teams juggle fragmented tools: spreadsheets, siloed WMS screens, and heavy ERP clients that are slow to demo and expensive to provision. Portfolio and sales demos of “ERP capability” often fail because they either:

1. **Oversimplify** inventory into a toy CRUD list, or  
2. **Over-engineer** with a real backend that cannot be shared instantly.

STOCKFLOW solves the demo gap: a self-contained, persisted, role-based ERP UI that boots instantly, seeds realistic Indian business data, and walks users through end-to-end flows (buy → receive → store → transfer → sell → value → report → audit) with zero infrastructure.

---

## 3. Goals

| # | Goal | Success signal |
|---|------|----------------|
| G1 | Deliver a complete **frontend ERP** covering 18 modules | All modules navigable with seeded data |
| G2 | Enforce **RBAC** across 9 demo roles | Sidebar, routes, and actions respect role |
| G3 | Persist demo state locally | Zustand + persist survives refresh |
| G4 | Model authentic **status workflows** (PO / SO / Transfer) | Transitions visible and gated by role |
| G5 | Indian business defaults | INR, GSTIN-style fields, GST-aware finance views |
| G6 | Portfolio-grade UX | Theme toggle, command palette, global search, a11y basics |
| G7 | Instant demo reset | One-click restore of seed data |
| G8 | Clear brand identity | Deep Navy / Electric Blue / Emerald system applied consistently |

---

## 4. Non-Goals

| Non-goal | Rationale |
|----------|-----------|
| Real backend / API / database | Portfolio constraint; all data is client-side |
| Real authentication / SSO / password hashing | Demo login only; shared password `Demo@123` |
| Real OTP / SMS / email delivery | Fixed demo OTP `123456` |
| Payment gateways / banking integrations | Out of scope for portfolio |
| Multi-tenant SaaS hosting | Single-browser demo instance |
| Hardware barcode scanners / label printers | UI simulation of barcode/QR only |
| Live EDI / marketplace connectors | Simulated procurement & sales only |
| Mobile native apps | Responsive web only |
| Full accounting GL / statutory filing | Valuation & finance **views**, not compliance filing |
| Offline-first PWA sync conflict resolution | Optional PWA niceties only if time; not required |

---

## 5. Target Audience

| Audience | What they evaluate | How STOCKFLOW serves them |
|----------|--------------------|---------------------------|
| **Enterprise clients** | Domain fit, workflow depth, GST/INR readiness | Guided module tour; Indian seed data; approval workflows |
| **Investors / product leaders** | Differentiation, scope ambition, UX polish | Landing story; metrics dashboards; brand coherence |
| **Employers / hiring managers** | React architecture, state design, RBAC, attention to detail | Clean module boundaries; Zustand stores; permission matrix |
| **Demo facilitators** | Zero-setup walkthrough | Seeded roles, reset, OTP shortcut, command palette |

---

## 6. Product Positioning

STOCKFLOW is **inspired by**—not a clone of—enterprise suites such as:

| Reference | Inspiration taken | STOCKFLOW distinction |
|-----------|-------------------|------------------------|
| **SAP Fiori** | Role tiles, enterprise density, clear action hierarchy | Lightweight SPA; no ABAP/backend; instant demo |
| **Oracle NetSuite** | Unified ERP modules (inventory + purchasing + sales) | Frontend-only; portfolio narrative |
| **Microsoft Dynamics 365** | Warehouse ops + finance visibility | No Azure AD; mock RBAC |
| **Odoo** | Modular inventory/warehouse UX | Single polished React app vs. multi-app Odoo |

**Positioning statement:**  
*STOCKFLOW ERP is a frontend-only enterprise inventory & warehouse portfolio product that packages production-like WMS/IMS workflows, Indian tax/currency context, and role-based demos into a zero-infrastructure experience for stakeholders evaluating product craft.*

---

## 7. Frontend-Only Constraints

| Constraint | Implication for implementation |
|------------|--------------------------------|
| No server | Zustand stores + `persist` middleware hold all entities |
| No real auth | Login validates against seeded users; session in persisted store |
| No real 2FA | OTP step accepts `123456` only |
| No network dependency (runtime) | After build, app works offline once assets cached (browser-dependent) |
| “Approvals” are UI state | Status transitions mutate local records + write audit entries |
| “Exports” are client-side | CSV / JSON / print-friendly views generated in browser |
| “Notifications” are in-app | Toast + notification center from local events |
| Seed / reset | Deterministic seed fixtures replace store state |

---

## 8. Tech Stack Summary

| Layer | Choice |
|-------|--------|
| Language | TypeScript |
| UI library | React |
| Build tool | Vite |
| State | Zustand (+ persist) |
| Routing | React Router (or equivalent SPA router) |
| Styling | CSS variables / design tokens (Deep Navy system); light & dark |
| Charts / analytics | Client chart library as needed for dashboard/reports |
| Icons | Consistent icon set across modules |
| Forms / tables | Shared form + data-table patterns |
| Persistence | `localStorage` (or equivalent) via Zustand persist |
| Currency / locale | INR (`en-IN`), GST fields |

**Demo credentials (all roles):** password `Demo@123` · OTP `123456`

---

## 9. Success Metrics

| Metric | Target |
|--------|--------|
| Module coverage | 18/18 modules with primary screens |
| Role coverage | 9/9 demo accounts usable end-to-end |
| Persistence | Critical CRUD survives hard refresh |
| Workflow fidelity | PO, SO, Transfer status machines fully navigable |
| Demo time-to-first-insight | < 60s from landing → dashboard KPI view |
| Accessibility baseline | Keyboard nav for primary flows; focus states; contrast |
| Theme completeness | Light + dark across shell + module screens |
| Portfolio clarity | Landing communicates product + CTA to demo login |

---

## 10. Portfolio Presentation Goals

1. **First impression:** Landing communicates brand + tagline before login.  
2. **Credibility:** Dense tables, filters, status badges, audit trails—not toy forms.  
3. **Storytelling:** Role switch narrative (“as Warehouse Manager…”) via quick login cards.  
4. **Technical signal:** Clear store boundaries, typed entities, permission guards.  
5. **Reset confidence:** Demo never “breaks”; seed reset restores a known-good world.  
6. **Indian market relevance:** INR formatting, GST %, HSN-style fields where appropriate.

---

## 11. Brand Identity

### 11.1 Color system

| Token | Role | Suggested use |
|-------|------|----------------|
| **Deep Navy / Indigo** | Primary | App shell, primary buttons, headers, key text |
| **Electric Blue** | Secondary | Links, focus rings, informational accents, charts |
| **Emerald** | Accent / success | Positive KPIs, received/delivered states, confirmations |
| **Amber** | Warning | Low stock, pending approvals, discrepancy flags |
| **Rose** | Danger | Errors, reject/cancel, destructive actions |
| **Slate / Off-white** | Background (light) | Page canvas, cards, table chrome |
| Dark surfaces | Background (dark) | Elevated panels on deep slate/navy base |

### 11.2 Theme modes

| Mode | Behavior |
|------|----------|
| **Light** | Off-white / slate canvas; navy text; high-contrast tables |
| **Dark** | Deep navy/slate surfaces; Electric Blue accents; muted borders |
| **Toggle** | Persisted user preference in settings / local store |
| **System sync (optional)** | May follow OS preference until user overrides |

### 11.3 Brand expression

- Product name **STOCKFLOW** is a hero-level signal on landing.  
- Tagline: **Intelligent Inventory. Seamless Operations.**  
- Status badges use semantic colors (Emerald / Amber / Rose / Blue).  
- Avoid generic purple-gradient SaaS clichés; stay on Navy–Blue–Emerald axis.

---

## 12. High-Level Module Map

| # | Module |
|---|--------|
| 1 | Executive Dashboard |
| 2 | Product & SKU |
| 3 | Inventory |
| 4 | Warehouse |
| 5 | Stock Transfer |
| 6 | Procurement & Purchase |
| 7 | Supplier |
| 8 | Sales & Order |
| 9 | Customer |
| 10 | Barcode & QR |
| 11 | Batch & Serial |
| 12 | Returns |
| 13 | Inventory Valuation & Finance |
| 14 | Reports & Analytics |
| 15 | Notifications & Alerts |
| 16 | User & Team |
| 17 | Audit Logs |
| 18 | Settings |

Detailed breakdown: see `04-modules-and-feature-breakdown.md`.

---

## 13. Related Documents

| Doc | Purpose |
|-----|---------|
| [02 — PRD](./02-product-requirements-document.md) | Stakeholders, stories, epics, NFRs, risks |
| [03 — Functional Requirements](./03-functional-requirements.md) | Numbered FRs |
| [04 — Modules & Features](./04-modules-and-feature-breakdown.md) | Per-module implementation blueprint |
| [05 — Roles & Permissions](./05-user-roles-and-permissions.md) | RBAC matrix & enforcement |

---

## 14. Document Control

| Version | Date | Notes |
|---------|------|-------|
| 1.0 | 2026-03-15 | Initial implementation-ready overview |
