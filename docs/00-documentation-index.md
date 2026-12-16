# STOCKFLOW ERP — Documentation Index

**Product:** STOCKFLOW ERP  
**Tagline:** Intelligent Inventory. Seamless Operations.  
**Scope:** Frontend-only enterprise portfolio ERP (React + TypeScript + Zustand)

## How to use this documentation

1. Read **01–05** for product scope, requirements, modules, and RBAC.
2. Read **06–10** for IA, workflows, data model, state, and design system.
3. Read **11–15** for pages, auth simulation, reports, rules, and seed data.
4. Read **16–20** for architecture, QA, roadmap, acceptance, and future work.
5. Use **21** as the execution plan and **22** as the copy-paste implementation prompt.
6. Use **[`prompts/`](./prompts/README.md)** for phase-wise copy-paste prompts (one new chat per phase; Global Rules embedded in each file).
7. Always check root `DEVELOPMENT_STATUS.md` before continuing after a context reset.

## Document map

| # | Document | Purpose |
|---|----------|---------|
| 00 | [Documentation Index](./00-documentation-index.md) | This file |
| 01 | [Project Overview](./01-project-overview.md) | Vision, brand, constraints, success metrics |
| 02 | [Product Requirements Document](./02-product-requirements-document.md) | PRD, personas, epics, NFRs |
| 03 | [Functional Requirements](./03-functional-requirements.md) | Numbered Must/Should FRs |
| 04 | [Modules & Feature Breakdown](./04-modules-and-feature-breakdown.md) | 18 modules, full feature specs |
| 05 | [User Roles & Permissions](./05-user-roles-and-permissions.md) | RBAC matrix and enforcement |
| 06 | [Information Architecture](./06-information-architecture.md) | Routes, nav, search, command palette |
| 07 | [User Flows & Workflows](./07-user-flows-and-workflows.md) | End-to-end operational flows |
| 08 | [Database & Data Model](./08-database-and-data-model.md) | Conceptual Zustand entity model |
| 09 | [Zustand State Management](./09-zustand-state-management.md) | Stores, services, persistence |
| 10 | [UI/UX Design System](./10-ui-ux-design-system.md) | Tokens, components, motion, landing |
| 11 | [Page & Component Inventory](./11-page-and-component-inventory.md) | Pages → components → stores |
| 12 | [Authentication & Security](./12-authentication-and-security.md) | Demo auth/2FA + security disclosure |
| 13 | [Reporting & Analytics](./13-reporting-and-analytics.md) | Reports, KPIs, export definitions |
| 14 | [Validation & Business Rules](./14-validation-and-business-rules.md) | Zod rules and domain invariants |
| 15 | [Demo Data & Seed Strategy](./15-demo-data-and-seed-strategy.md) | Deterministic Indian demo dataset |
| 16 | [Technical Architecture](./16-technical-architecture.md) | Folder structure and layering |
| 17 | [Testing & QA](./17-testing-and-quality-assurance.md) | Manual + automated QA |
| 18 | [Development Roadmap](./18-development-roadmap.md) | Phases A–M |
| 19 | [Acceptance Criteria](./19-acceptance-criteria.md) | Testable completion checklist |
| 20 | [Future Enhancements](./20-future-enhancements.md) | Out-of-scope post-v1 ideas |
| 21 | [Implementation Plan](./21-implementation-plan.md) | Ordered build plan with exits |
| 22 | [Master Implementation Prompt](./22-master-implementation-prompt.md) | Agent/developer execution prompt |
| 23 | [Phase-Wise Prompts (Full)](./23-phase-wise-prompts-full.md) | Copy-paste prompts for every phase end-to-end |
| — | [Client Presentation Walkthrough](./CLIENT-PRESENTATION-WALKTHROUGH.md) | Full client-ready end-to-end presentation (45–60 min) |
| — | [Demo Walkthrough](./DEMO_WALKTHROUGH.md) | Short interview / client demo script (~6–8 min) |
| — | [Phase Prompt Pack](./prompts/README.md) | Self-contained phase files in `docs/prompts/` (A→N); paste one file per new chat |

## Non-negotiables

- Frontend-only — no backend, API server, or real auth provider.
- Zustand + persist is the system of record.
- Cross-module stock/order workflows must update shared state consistently.
- Every visible control must perform a real action against state.
- Demo security is simulated and must be disclosed as such.
- Landing page quality must match premium SaaS portfolio standards (CareSuite-class).

## Demo access (reference)

| Role | Email | Password | OTP |
|------|-------|----------|-----|
| Super Admin | `admin@stockflow.demo` | `Demo@123` | `123456` |
| Warehouse Manager | `warehouse@stockflow.demo` | `Demo@123` | `123456` |
| Inventory Manager | `inventory@stockflow.demo` | `Demo@123` | `123456` |
| Procurement Manager | `procurement@stockflow.demo` | `Demo@123` | `123456` |
| Sales Manager | `sales@stockflow.demo` | `Demo@123` | `123456` |
| Finance Manager | `finance@stockflow.demo` | `Demo@123` | `123456` |
| Operations Manager | `operations@stockflow.demo` | `Demo@123` | `123456` |
| Auditor | `auditor@stockflow.demo` | `Demo@123` | `123456` |
| Warehouse Staff | `staff@stockflow.demo` | `Demo@123` | `123456` |
