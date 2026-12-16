# 20 — Future Enhancements

**Product:** STOCKFLOW ERP  
**Document:** 20 — Future Enhancements  
**Version:** 1.0  
**Status:** Post-portfolio roadmap (planning only)  

> **OUT OF SCOPE for v1.**  
> STOCKFLOW v1 is a **frontend-only portfolio / demo ERP**. Everything in this document is explicitly **not required** for Phase A–M acceptance ([18](./18-development-roadmap.md), [19](./19-acceptance-criteria.md)). Do not implement these during the v1 build unless product owner re-opens scope.

---

## 1. Purpose

Capture credible **next-horizon** capabilities so stakeholders see a path from portfolio demo → production-grade Inventory & Warehouse ERP—without confusing reviewers about what ships now.

| Horizon | Meaning |
|---------|---------|
| **v1 (now)** | Client-only React app; Zustand persist; demo auth/2FA; simulated workflows |
| **v2+** | Items in this doc | 

---

## 2. Out-of-Scope Banner (v1)

| Category | v1 stance |
|----------|-----------|
| Real backend / DB / API | ❌ Out of scope |
| Real auth / SSO / OTP delivery | ❌ Out of scope |
| Multi-tenant SaaS | ❌ Out of scope |
| EDI / marketplace connectors | ❌ Out of scope |
| Hardware RF / printers | ❌ Out of scope |
| AI model training / forecasting prod | ❌ Out of scope |
| Native mobile apps | ❌ Out of scope |
| Offline PWA conflict sync | ❌ Out of scope |
| Accounting product integrations | ❌ Out of scope |
| Live FX / multi-currency engine | ❌ Out of scope |
| Realtime multi-user websockets | ❌ Out of scope |

Landing, README, and login must continue to state **frontend-only portfolio** until a backend initiative starts.

---

## 3. Enhancement Catalog

Each item: summary, value, rough prerequisites, suggested horizon. All marked **OUT OF SCOPE — v1**.

---

### 3.1 Real Backend & System of Record

**Status:** OUT OF SCOPE — v1  

Replace Zustand-as-source-of-truth with API + database while keeping React UI.

| Aspect | Direction |
|--------|-----------|
| API | REST and/or GraphQL (e.g. NestJS / .NET / Spring) |
| DB | PostgreSQL; optional Redis cache |
| Mapping | `lib/services/*` become API clients; stores become caches |
| Migrations | Prisma/Drizzle/EF; seed moves server-side |
| Value | Multi-user truth, backups, audit integrity, enterprise procurement |

**Prerequisites:** Auth service; tenancy model; migration of entity schemas from [08](./08-database-and-data-model.md).

**Horizon:** v2 foundation.

---

### 3.2 Real Authentication & 2FA

**Status:** OUT OF SCOPE — v1  

| Aspect | Direction |
|--------|-----------|
| Identity | Email/password hashing (Argon2/bcrypt); OAuth2/OIDC; optional SAML SSO |
| MFA | TOTP (authenticator apps), WebAuthn, SMS/email OTP via provider |
| Session | HTTP-only cookies / rotating refresh tokens; device sessions |
| Retire | Shared `Demo@123` and fixed OTP `123456` |

**Value:** Production security; customer trust.  
**Horizon:** v2 (parallel with backend).

---

### 3.3 Multi-Tenant SaaS

**Status:** OUT OF SCOPE — v1  

| Aspect | Direction |
|--------|-----------|
| Isolation | Tenant ID on every row; schema-per-tenant or RLS |
| Admin | Super-admin console for orgs, billing plans, feature flags |
| Domains | Custom domain / subdomain routing |
| Seed | Per-tenant onboarding wizard instead of global demo seed |

**Value:** Sell STOCKFLOW as hosted product.  
**Horizon:** v2–v3.

---

### 3.4 EDI & Trading Partner Integrations

**Status:** OUT OF SCOPE — v1  

| Aspect | Direction |
|--------|-----------|
| Standards | EDIFACT / X12 / custom JSON AS2 |
| Documents | PO, ASN, invoice, inventory advice |
| Mapping | Partner profiles; document translation layer |
| UX | Integration health dashboard; reprocess failed messages |

**Value:** Enterprise procurement/sales automation.  
**Horizon:** v3+.

---

### 3.5 WMS RF Gun / Wearable Mode

**Status:** OUT OF SCOPE — v1  

| Aspect | Direction |
|--------|-----------|
| UI | High-contrast, large-tap, scan-first task flows |
| Devices | Browser fullscreen on industrial handhelds; optional native shell |
| Tasks | Directed putaway, pick, pack, cycle count queues |
| Offline | Queue scans when warehouse Wi-Fi drops (ties to PWA) |

**Value:** Floor productivity beyond desktop ERP.  
**Horizon:** v3.

---

### 3.6 AI Demand Forecasting

**Status:** OUT OF SCOPE — v1  

| Aspect | Direction |
|--------|-----------|
| Models | Time-series demand; seasonality; promo lifts |
| Inputs | Sales history, lead times, stockouts |
| Outputs | Reorder suggestions, transfer recommendations |
| UX | Explainable forecasts; accept/reject → PR/PO draft |

**v1 note:** Decorative “insights” without real ML remain optional polish only—not this enhancement.

**Horizon:** v3+ (needs backend data history).

---

### 3.7 Mobile Native Applications

**Status:** OUT OF SCOPE — v1  

| Aspect | Direction |
|--------|-----------|
| Stack | React Native / Flutter; or Capacitor wrap |
| Scope | Approvals, scan, transfer confirm, notifications push |
| Parity | Not full desktop settings/admin initially |

**Value:** On-the-go managers + floor staff.  
**Horizon:** v3.

---

### 3.8 Offline-First PWA & Sync

**Status:** OUT OF SCOPE — v1  

| Aspect | Direction |
|--------|-----------|
| Cache | Service worker asset + data packets |
| Sync | Outbox pattern; conflict resolution (CRDT or version vectors) |
| UX | Offline banner; pending mutation queue |

**v1 note:** “Works after load without network” for static assets is incidental—not full offline ERP sync.

**Horizon:** v3 (especially with RF mode).

---

### 3.9 Accounting Integrations (Tally / Zoho Books / Others)

**Status:** OUT OF SCOPE — v1  

| Aspect | Direction |
|--------|-----------|
| Tally | Voucher export / TallyPrime XML or API bridge |
| Zoho Books | OAuth; invoice/bill sync; chart of accounts map |
| Others | QuickBooks, Xero regionalization |
| UX | Mapping wizard; sync logs; tax code alignment (GST) |

**Value:** Close the loop from warehouse valuation → books.  
**Horizon:** v2–v3 (India-first: Tally + Zoho).

---

### 3.10 Advanced Barcode / Camera Scanning

**Status:** OUT OF SCOPE — v1  

| Aspect | Direction |
|--------|-----------|
| Capture | Continuous camera scan (BarcodeDetector / Quagga-class) |
| Symbologies | Code128, QR, DataMatrix, GS1 |
| Hardware | USB/HID wedge scanners as keyboard; Bluetooth SPP |
| Labels | ZPL/EPL printer integrations |

**v1 note:** `react-qr-code` generation + manual/lookup simulation only.

**Horizon:** v2 UI; v3 hardware.

---

### 3.11 Real-Time Collaboration (WebSockets)

**Status:** OUT OF SCOPE — v1  

| Aspect | Direction |
|--------|-----------|
| Transport | WebSocket / SSE |
| Events | Stock changes, approval requests, low-stock alerts |
| UX | Live badges; presence (“who is editing PO”) |
| Conflict | Optimistic UI + server version checks |

**v1 note:** last-write-wins `localStorage` is acceptable for portfolio.

**Horizon:** v2 with backend.

---

### 3.12 Multi-Currency & Live FX

**Status:** OUT OF SCOPE — v1  

| Aspect | Direction |
|--------|-----------|
| Currencies | INR base + USD/EUR/etc. |
| FX | Provider rates (RBI/ECB/commercial API); as-of dating |
| Docs | PO/SO currency; realized FX on receipt/payment stubs |
| Reports | Consolidated INR valuation |

**v1 note:** INR-only (`en-IN`) is intentional.

**Horizon:** v3.

---

### 3.13 Additional Post-v1 Ideas (Backlog)

All **OUT OF SCOPE — v1**:

| Idea | Notes |
|------|-------|
| Statutory GST filing / e-invoicing IRP | Compliance product; not finance views |
| Landed cost & multi-leg inbound | Advanced procurement costing |
| 3PL billing & billing rules | Warehouse commercial layer |
| Slotting optimization | WMS science |
| Yard management | Trailer/dock scheduling |
| Quality holds / QA inspection workflows | Beyond simple quarantine qty |
| Subscription / billing for SaaS | Entitlements + metering |
| Advanced BI warehouse (ClickHouse) | Heavy analytics |
| Workflow builder (no-code approvals) | Configurable BPM |
| Customer/supplier portals | External B2B login |
| Marketplace connectors (Amazon/Flipkart) | Channel inventory |
| Digital signatures on GRN/POD | Legal evidence packs |
| SOC2 / ISO controls automation | Enterprise security program |

---

## 4. Suggested Sequencing (After v1)

```text
v1 Portfolio demo (frontend-only)
    ↓
v2 Backend + real auth + tenancy MVP + REST sync of current modules
    ↓
v2.x Accounting connectors (Zoho/Tally) + better scanning + websockets
    ↓
v3 RF/PWA offline + AI forecasting + native companion + EDI
```

Architecture prep already done in v1: **domain services boundary** ([16](./16-technical-architecture.md)) so UI need not be rewritten—only service internals and persistence.

---

## 5. Decision Log Guidance

When promoting an item from this list into active scope:

1. Create a short ADR in `docs/adr/` (or `DEVELOPMENT_STATUS.md` note).  
2. Update non-goals in [01](./01-project-overview.md) / [02](./02-product-requirements-document.md).  
3. Add acceptance criteria—do **not** silently expand [19](./19-acceptance-criteria.md) without version bump.  
4. Keep demo mode available for sales even after backend exists.

---

## 6. Related Documents

| Doc | Relationship |
|-----|----------------|
| [01 — Overview](./01-project-overview.md) | Non-goals |
| [02 — PRD](./02-product-requirements-document.md) | Out of scope table |
| [16 — Architecture](./16-technical-architecture.md) | Future API adapter path |
| [18 — Roadmap](./18-development-roadmap.md) | v1 phases A–M only |

---

## 7. Document Control

| Version | Date | Notes |
|---------|------|-------|
| 1.0 | 2026-03-15 | Post-portfolio enhancement backlog; all items OOS for v1 |
