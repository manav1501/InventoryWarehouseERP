# STOCKFLOW ERP

**Intelligent Inventory. Seamless Operations.**

Frontend-only inventory and warehouse ERP for an Indian demo company. Stock, purchases, transfers, sales, GST, reports, and audit all run in the browser (Zustand + local persistence). There is no backend API.

> Portfolio demonstration — auth, OTP, and RBAC are simulated locally. Not production-grade security.

## Quick start

```bash
npm install
npm run dev      # http://localhost:5173
npm run build
npm test
```

1. Open `/`
2. **Explore Live Demo** → pick a persona (or `/login`)
3. Password `Demo@123` · OTP `123456`
4. Optional profile setup, then `/app`

## Demo accounts

| Role | Email |
|------|--------|
| Super Admin | `admin@stockflow.demo` |
| Warehouse Manager | `warehouse@stockflow.demo` |
| Inventory Manager | `inventory@stockflow.demo` |
| Procurement Manager | `procurement@stockflow.demo` |
| Sales Manager | `sales@stockflow.demo` |
| Finance Manager | `finance@stockflow.demo` |
| Operations Manager | `operations@stockflow.demo` |
| Auditor | `auditor@stockflow.demo` |
| Warehouse Staff | `staff@stockflow.demo` |

Password for every role: **`Demo@123`** · Verification code: **`123456`**

Reset the seeded company from **Settings → Demo** (type `RESET`) as Super Admin. Theme preference is kept.

## Architecture

```text
src/
  app/           Theme + MotionConfig
  components/    Shell, DataTable, charts, overlays
  config/        NAV, RBAC matrix, demo accounts
  lib/services/  Domain facades → operations (mutations + audit)
  modules/       Lazy-loaded ERP pages
  seed/          Deterministic Indian demo company
  stores/        Zustand domain / auth / settings (persist)
  routes/        Router + module gates
```

| Concern | Approach |
|---------|----------|
| State | Zustand + `localStorage` (`stockflow:domain`, `sf-auth`, settings) |
| Auth | Simulated session + fixed OTP `123456` |
| Stock | `available = onHand − reserved − damaged − quarantined` |
| Transfers | In-transit on the document — never duplicated on-hand |
| Reports | `reportService` over live Zustand; CSV / XLSX / PDF client-side |
| RBAC | 9 roles · sidebar, routes, and service `assertCan` |

## Modules

Dashboard · Products · Inventory · Warehouses · Transfers · Procurement · Suppliers · Sales · Customers · Barcode · Batch/Serial · Returns · Finance/Valuation · Reports · Notifications · Users · Audit · Settings

## Screenshots

Capture after `npm run dev` (light + dark recommended):

| Shot | Path |
|------|------|
| Landing hero | `/` |
| Dashboard | `/app` |
| Inventory table | `/app/inventory` |
| PO detail / receive | `/app/procurement/orders` |
| Transfer detail | `/app/transfers` |
| Reports runner | `/app/reports` |

Drop images into `docs/screenshots/` and link them here when ready.

## Interview walkthrough (≈6–8 min)

Full script: [`docs/DEMO_WALKTHROUGH.md`](./docs/DEMO_WALKTHROUGH.md)

1. Landing brand + portfolio disclosure → Explore Live Demo  
2. Sign in as Super Admin → OTP → dashboard KPIs/charts  
3. Open a PO → partial receive → show inventory / audit  
4. Transfer dispatch → receive (no duplicate stock)  
5. SO reserve → pack → ship (or cancel release)  
6. Reports export CSV; toggle theme; Ctrl/⌘K palette  
7. Settings → Demo reset  

## Security disclosure

- Sign-in, MFA, and permissions are **simulated in the browser**
- Demo passwords are **not** written to persistent storage
- Company name, GSTIN (`27AABCU9603R1ZM`), stock, and documents are **illustrative**
- Not a statutory filing product and not affiliated with illustrative brand names on the landing page

## Known limits

- Order create forms start with one line (seeded multi-line docs still flow end-to-end)
- Finance is largely view/export per the permission matrix
- Invited users are records only — sign-in remains the nine demo accounts

## Docs

Product documentation lives in [`docs/`](./docs/) (`00`–`23`). Status and phase history: [`DEVELOPMENT_STATUS.md`](./DEVELOPMENT_STATUS.md).
