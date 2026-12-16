# STOCKFLOW ERP — Client Presentation Walkthrough

**Product:** STOCKFLOW — Inventory & Warehouse ERP  
**Tagline:** Intelligent Inventory. Seamless Operations.  
**Audience:** Client / stakeholder presentation  
**Recommended duration:** 45–60 minutes (full) · 15 minutes (executive summary)  
**Environment:** Frontend demo application with seeded Indian multi-warehouse data

---

## How to use this document

1. Start the app (`npm run dev`) and open the site in a browser.
2. Follow sections **in order** — each builds on the previous narrative.
3. Use **Super Admin** for the main path; switch personas only where noted.
4. Speaking notes are marked **Say:** · on-screen actions are marked **Do:** · optional deep-dives are marked **Optional:**.

### Demo credentials (all roles)

| Role | Email | Password | OTP |
|------|-------|----------|-----|
| Super Admin | `admin@stockflow.demo` | `Demo@123` | `123456` |
| Warehouse Manager | `warehouse@stockflow.demo` | `Demo@123` | `123456` |
| Inventory Manager | `inventory@stockflow.demo` | `Demo@123` | `123456` |
| Procurement Manager | `procurement@stockflow.demo` | `Demo@123` | `123456` |
| Sales Manager | `sales@stockflow.demo` | `Demo@123` | `123456` |
| Finance Manager | `finance@stockflow.demo` | `Demo@123` | `123456` |
| Operations Manager | `operations@stockflow.demo` | `Demo@123` | `123456` |
| Internal Auditor | `auditor@stockflow.demo` | `Demo@123` | `123456` |
| Warehouse Associate | `staff@stockflow.demo` | `Demo@123` | `123456` |

> **Disclosure for the client:** Authentication, OTP, and company data are **demo simulations** for walkthrough purposes. There is no live backend or production identity provider in this portfolio build.

---

## Agenda at a glance

| # | Section | Time | Goal |
|---|---------|------|------|
| 1 | Product vision & public landing | 5 min | Position STOCKFLOW and first impression |
| 2 | Sign-in, security gate & roles | 5 min | Show how people enter the system |
| 3 | Application shell & navigation | 5 min | How users move day to day |
| 4 | Dashboard & operational overview | 4 min | What leadership sees first |
| 5 | Masters: products, warehouses, parties | 6 min | Foundation data |
| 6 | Inbound journey: buy & receive | 8 min | Requisition → PO → GRN → stock |
| 7 | Network moves: transfers | 5 min | Multi-site without double counting |
| 8 | Outbound journey: sell & ship | 7 min | SO → reserve → pick → ship |
| 9 | Returns, batches & serials | 4 min | Traceability & reverse logistics |
| 10 | Floor ops: barcode workstation | 4 min | Warehouse associate experience |
| 11 | Finance, GST & valuation | 5 min | Money and compliance |
| 12 | Reports, audit & settings | 5 min | Governance and configuration |
| 13 | Role switch demo & close | 5 min | RBAC proof + Q&A |

**Executive 15-minute cut:** Sections 1 → 2 → 3 → 6 → 8 → 11 → 13.

---

# Part 1 — First impression

## Step 1. Public landing page (`/`)

**Do:** Open the root URL while signed out.

**What the client sees**

- Sticky header with the STOCKFLOW mark, marketing navigation, Login, and theme toggle.
- Hero: brand signal, headline *Intelligent Inventory. Seamless Operations.*, short value line, and primary CTAs (**Login** / **Explore capabilities**).
- Capability strip and deeper sections: capabilities, warehouse network, end-to-end flow, access (roles), FAQ, footer.

**Say:**  
“STOCKFLOW is positioned for Indian multi-warehouse inventory and warehouse operations — catalog truth, available-to-promise stock, GST-aware documents, and role-gated fulfillment. The landing page is the public story; everything after Login is the working ERP.”

**Walk the in-page story (scroll or use nav)**

| Anchor | What to highlight |
|--------|-------------------|
| **Capabilities** | Catalog, stock engine, valuation, procurement, sales, scan workstation |
| **Network** | Multi-site Indian warehouses; KPIs follow warehouse context |
| **Flow** | Six-step operating loop: requisition → PO → GRN → putaway/transfer → pick & ship → invoice & audit |
| **Access** | Nine operational personas with different home pages and permissions |
| **FAQ** | Stock math, role exploration, GST support |

**Click:** **Login** (header or hero).

---

## Step 2. Authentication journey

### 2.1 Login (`/login`)

**Do:** Choose **Super Admin** from the demo account list (or enter `admin@stockflow.demo`), password `Demo@123`, continue.

**Say:**  
“Users do not self-register into the company. In production this would be invite-based; here we provide nine ready personas so every role can be demonstrated.”

**Also mention**

- Forgot / reset password screens exist for the recovery path (`/forgot-password`, `/reset-password`).
- Legacy `/register` and `/demo` routes redirect into Login.

### 2.2 Two-factor verification (`/2fa`)

**Do:** Enter OTP `123456`. Optionally note “remember this browser.”

**Say:**  
“After password, a second factor is required before the app shell opens. In this demo the OTP is fixed so the walkthrough is reliable.”

### 2.3 Profile setup (`/app/profile-setup`)

**Do:** Briefly show display name / phone / preferred warehouse, then **Continue** or **Skip**.

**Say:**  
“First-time users can set profile preferences. Skipping still lands them on a role-appropriate home page.”

**Result for Super Admin:** Overview dashboard at `/app`.

---

# Part 2 — Living in the application

## Step 3. Application shell (every authenticated page)

**Do:** Stay on any `/app` page and point to chrome controls.

| Control | Purpose |
|---------|---------|
| **Sidebar** | Module navigation; items appear only if the role can view that module; nested children for dense areas (procurement, inventory, finance, barcode) |
| **Collapse rail** | Compact icon mode for floor / focus work |
| **Warehouse switcher** (header) | Scope KPIs and lists to one site or all warehouses (staff may only see assigned sites) |
| **Breadcrumbs** | Orientation within deep modules |
| **Global search** | Find products, orders, parties from the header |
| **Command palette** (`Ctrl` / `⌘` + `K`) | Jump to modules, open quick-create flows, search records |
| **Notifications** | Operational alerts; unread badge on sidebar |
| **Theme** | Light / dark; density also configurable in Settings |
| **Profile menu** | Theme switch, settings (if allowed), **Sign out** with confirmation |

**Say:**  
“Regardless of module, navigation, warehouse context, search, and alerts stay consistent. That is the daily operating surface.”

**Do (30s):** Open `Ctrl+K`, type “transfer” or “audit”, jump, then return to Overview.

---

## Step 4. Dashboard / Overview (`/app`)

**Do:** Open Overview as Super Admin.

**Highlight**

- Live KPIs derived from company seed data (stock value, low stock, open documents).
- Role-aware quick actions (e.g. invite user, new PO, new SO for admin).
- Charts and cards that respect warehouse filter where applicable.

**Say:**  
“This is the leadership landing page. Each persona lands somewhere different — Procurement on purchase orders, Staff on the barcode console, Auditor on the audit log — so the first screen matches their job.”

---

# Part 3 — Master data foundation

## Step 5. Products & catalog

**Do:** Sidebar → **Products** → `/app/products`.

**Show**

- SKU list with search / filters.
- Open one product detail (`/app/products/:id`): HSN, GST rate, UOM, reorder level, barcode / QR payload.
- Point to masters: **Categories**, **Brands**, **UOM**.

**Say:**  
“Every operational document hangs off the catalog. Reorder levels drive low-stock signals on the dashboard and procurement demand.”

**Optional:** Create flow at `/app/products/new` (create permission required).

---

## Step 6. Warehouses & locations

**Do:** **Warehouses** → `/app/warehouses`.

**Show**

- Multi-site list (Indian network: e.g. Mumbai, Pune, Bengaluru, etc.).
- Open a warehouse detail; mention capacity / receiving / pick concepts.
- **Locations** (`/app/locations`) — bins / zones where balances live.

**Say:**  
“Stock is never ‘just a number on a SKU.’ Balances are product + warehouse + location (and batch when required). Switching warehouse in the header re-scopes what the user is looking at.”

---

## Step 7. Suppliers & customers

**Do:** Briefly open **Suppliers** and **Customers**.

**Say:**  
“Trade masters carry GSTIN and commercial terms. Procurement owns suppliers; sales owns customers. Finance later invoices against the same parties.”

---

# Part 4 — Core operational journeys

## Step 8. Inbound: requisition → purchase order → goods receipt

This is the **buy-side** story. Present it as one continuous flow.

### 8.1 Requisitions (`/app/procurement/requisitions`)

**Do:** Open Requisitions.

**Say:**  
“Demand starts as an internal request — warehouse or operations raising SKU, quantity, and need-by. Dashboard low-stock cues often lead here.”

### 8.2 Purchase orders (`/app/procurement/orders`)

**Do:** Open the PO list → open an ordered/approved PO detail (`/app/procurement/orders/:poId`).

**Highlight**

- Line items with tax (CGST/SGST or IGST).
- Lifecycle statuses (draft → approval → ordered → receiving → closed).
- Actions to approve / order as the role allows.

**Say:**  
“The PO is the commercial commitment to the supplier. Tax lines are first-class for Indian GST workflows.”

### 8.3 Goods receipt (GRN)

**Do:** On the same PO detail, perform or walk through a **partial receive** into a receive location.

**What happens in the system**

- A GRN is posted.
- On-hand quantity increases at the destination location.
- Weighted average cost updates from the receipt.
- Ledger records the movement.
- Receipts are listed under `/app/procurement/receipts`.

**Say:**  
“Partial receipts are supported. Over-receive policy is controlled in Settings. Stock becomes real only when goods are received — not when the PO is raised.”

---

## Step 9. Network integrity: stock transfers

**Do:** **Stock Transfers** → `/app/transfers` → open or create a transfer (`/app/transfers/new`).

**Walk the lifecycle**

1. Create / approve transfer (source warehouse → destination).
2. **Dispatch** — source on-hand decreases; quantity is **in transit** on the transfer document.
3. **Receive** — destination on-hand increases only on receive.
4. Mention **discrepancy** handling (short / scrap) so missing stock is not silently invented.

**Say:**  
“This is a critical ERP invariant: we never double-count. In-transit stock is visible, but it does not sit in both warehouses at once.”

---

## Step 10. Outbound: sales order → fulfillment → shipment

### 10.1 Sales orders (`/app/sales/orders`)

**Do:** Open SO list → open a confirmed order detail (`/app/sales/orders/:soId`).

### 10.2 Fulfillment stages (same detail page)

Walk status progression:

| Stage | What the client should understand |
|-------|-----------------------------------|
| **Reserve** | Available-to-promise drops; on-hand is not yet issued |
| **Picking / Packed** | Floor execution against reserved lines |
| **Ship** | On-hand reduces once; shipment appears under `/app/sales/shipments` |
| **Cancel (if reserved)** | Reserved quantity is released back to available |

**Core formula to state clearly**

> **Available = On hand − Reserved − Damaged − Quarantined**

**Say:**  
“Sales never ships from a made-up number. Reservation protects ATP for other orders; shipping is the single issue event.”

---

## Step 11. Returns (`/app/returns`)

**Do:** Open Returns; open or describe a return detail.

**Say:**  
“Customer or supplier returns disposition stock — restock, damaged, or quarantine — so reverse logistics updates the same ledger truth as inbound and outbound.”

---

## Step 12. Batch & serial traceability

**Do:** **Batch & Serial Tracking** → `/app/batches` and `/app/serials`.

**Say:**  
“Lots support expiry and quarantine status; serials track unit-level life cycle (in stock, reserved, shipped). Receipts can bind to lots where the SKU requires it — important for regulated or high-value inventory.”

---

## Step 13. Barcode / scan workstation

**Do:** Sign out → sign in as **Warehouse Associate** (`staff@stockflow.demo`) *or* open `/app/barcode` as a role that can access it.

**Show**

- Scan console modes: lookup, receive, pick, transfer, adjust.
- Labels (`/app/barcode/labels`) and scan history (`/app/barcode/history`).
- Narrow sidebar and warehouse-scoped context for staff.

**Say:**  
“Floor users should not hunt through office menus. They land on the scan workstation and execute receive, pick, transfer, and adjust against live balances.”

---

# Part 5 — Finance, insight & governance

## Step 14. Finance suite

**Do:** As Finance Manager or Super Admin → `/app/finance`.

| Screen | Path | Talking point |
|--------|------|----------------|
| Finance home | `/app/finance` | Hub for AR/AP and compliance |
| Invoices | `/app/finance/invoices` | Document lines with CGST / SGST / IGST |
| Invoice detail | `/app/finance/invoices/:id` | Tax breakdown transparency |
| Payments | `/app/finance/payments` | Cash application |
| Tax / GST | `/app/finance/tax` | Period GST rollup |
| Aging | `/app/finance/aging` | Receivables aging |
| Cost history | `/app/finance/cost-history` | Cost change trail |
| Valuation | `/app/finance/valuation` | Inventory value (WAC / FIFO views) |

**Say:**  
“Operational documents and finance share one company record. GST is not a bolt-on report — it lives on the commercial lines.”

---

## Step 15. Reports (`/app/reports`)

**Do:** Open the report catalog; run one example (e.g. **Inventory summary** or **GST summary**).

**Examples the client will recognize**

- Inventory summary / valuation / aging / low stock / out of stock  
- Warehouse performance & utilization  
- Purchase, supplier, sales, customer reports  
- Transfer, adjustment, batch expiry, serial, returns  
- Order fulfillment, audit report, GST summary  

**Say:**  
“Reports are runnable views over the same live demo data, with export for review packs.”

---

## Step 16. Notifications, users, roles, audit, settings

### 16.1 Notifications (`/app/notifications`)

Operational alerts from receives, shortages, approvals, etc.

### 16.2 Users & invites (`/app/users`, `/app/users/invite`)

**Say:**  
“Administrators invite people into the company. Self-serve public registration is intentionally disabled.”

### 16.3 Roles (`/app/roles`)

**Do:** Open the role × module matrix.

**Say:**  
“Permissions are module- and verb-aware — view, create, edit, approve, and so on. The sidebar and deep links both enforce the same rules; unauthorized routes land on Access Denied.”

### 16.4 Audit log (`/app/audit`)

**Do:** Filter by module or action.

**Say:**  
“Mutations leave an append-only trail. The Auditor persona is read-oriented for compliance reviews.”

### 16.5 Settings (`/app/settings`)

**Highlight groups**

- Appearance (theme, density)  
- Locale / company / GSTIN (admin)  
- Stock policies (negative stock, over-receive, reorder alerts)  
- Demo data export / reset (for returning the seed to baseline)

---

# Part 6 — Role experience & closing

## Step 17. Role switch demonstration (5 minutes)

Use a second browser profile or sign out / sign in.

| Persona | Lands on | Show in 60 seconds |
|---------|----------|--------------------|
| Procurement Manager | Purchase orders | Only buy-side nav; no sales depth |
| Sales Manager | Sales orders | Customers / SO / returns focus |
| Warehouse Manager | Warehouses | Transfers + barcode + receiving |
| Finance Manager | Finance home | Invoices, tax, reports |
| Internal Auditor | Audit | Read/export posture; limited mutations |
| Warehouse Associate | Barcode | Floor console; scoped warehouses |

**Say:**  
“Same product, different job. Users are not overwhelmed with modules they cannot use.”

---

## Step 18. Closing narrative

**Do:** Return to Overview or Landing; optional Settings → demo **RESET** to restore seed.

**Close with three sentences**

1. **One stock truth** — available quantity is computed; transfers never double-count; ledger explains every change.  
2. **One operating loop** — buy, move, sell, return, value, and audit share the same company data.  
3. **Role-fit UX** — nine personas, gated navigation, warehouse context, search, and floor scan paths.

**Invite questions on**

- FIFO / WAC valuation  
- Batch recall / expiry  
- GST split behaviour  
- Staff vs Auditor RBAC  
- Roadmap to a real API / SSO (future)

---

# Appendix A — Full module map (presenter cheat sheet)

| Area | Primary paths |
|------|----------------|
| Overview | `/app` |
| Products | `/app/products`, `/new`, `/:id`, `/:id/edit` · `/app/categories` · `/app/brands` · `/app/uom` |
| Inventory | `/app/inventory` · adjustments · cycle-counts · reconcile · aging · ledger · valuation |
| Warehouses | `/app/warehouses` · locations |
| Transfers | `/app/transfers` |
| Procurement | `/app/procurement/requisitions` · `orders` · `receipts` |
| Suppliers | `/app/suppliers` |
| Sales | `/app/sales/orders` · `shipments` |
| Customers | `/app/customers` |
| Returns | `/app/returns` |
| Batch / serial | `/app/batches` · `/app/serials` |
| Barcode | `/app/barcode` · `labels` · `history` |
| Finance | `/app/finance` · invoices · payments · tax · aging · cost-history · valuation |
| Reports | `/app/reports` · `/app/reports/:reportKey` |
| Foundation | `/app/notifications` · `users` · `roles` · `audit` · `settings` |

---

# Appendix B — Edge / system screens

| Path | When it appears |
|------|-----------------|
| `/access-denied` | Role lacks module or verb for the URL |
| `/session-expired` | Session TTL elapsed; user must sign in again |
| Boot splash | First load while workspace data hydrates |

---

# Appendix C — Suggested live demo script (15 minutes)

1. Landing hero + Flow section (2 min)  
2. Login as Super Admin + OTP (1 min)  
3. Shell: warehouse switcher + `Ctrl+K` (1 min)  
4. PO receive → show inventory / ledger impact (4 min)  
5. Transfer dispatch → receive (2 min)  
6. SO reserve → ship + state the available formula (3 min)  
7. Finance invoice / GST + Audit peek (2 min)  
8. Close + Q&A  

---

*Document version: client presentation pack · aligned to current STOCKFLOW routes and demo personas.*
