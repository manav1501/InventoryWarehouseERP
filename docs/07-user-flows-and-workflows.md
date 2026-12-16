# 07 — User Flows and Workflows

**Product:** STOCKFLOW ERP  
**Tagline:** Intelligent Inventory. Seamless Operations.  
**Scope:** Frontend-only · simulated backend via Zustand · INR / GST / Indian context

This document specifies step-by-step user flows with decision points, validation rules, and Mermaid diagrams for core operational workflows.

---

## Conventions

| Symbol | Meaning |
|--------|---------|
| → | Next step |
| ◆ | Decision |
| ✦ | System / service action (domain service, not raw UI mutation) |
| ⚠ | Validation / error path |
| ✓ | Success terminal |

All stock mutations go through **domain services** (`lib/services/*`) which orchestrate stores transactionally. See [09 — Zustand State Management](./09-zustand-state-management.md).

---

## 1. Landing → Demo Login → 2FA → Dashboard

### Steps

1. User opens `/` (Landing).
2. Clicks **Try Demo** → `/demo` **or** **Sign in** → `/login`.
3. **Demo Select** (`/demo`):
   - Choose persona (Admin, Warehouse Manager, …) and optional company seed.
   - Click **Enter STOCKFLOW**.
4. ✦ `authService.demoLogin(personaId)`:
   - Sets user, role, permissions, session expiry.
   - If persona has `mfaEnabled` → set `mfaPending=true`, navigate `/2fa`.
   - Else navigate `/app` (or `redirect`).
5. **Login** (`/login`) alternative:
   - Enter email + password (demo credentials).
   - ⚠ Invalid → inline error, no navigation.
   - ✦ On success → same MFA branch as demo login.
6. **2FA** (`/2fa`):
   - Enter 6-digit OTP (demo accepts fixed code e.g. `123456` or persona-specific).
   - ◆ Valid? → clear `mfaPending`, mark session verified → `/app`.
   - ◆ Invalid? → remaining attempts; lockout toast after N fails → stay on `/2fa`.
7. **Dashboard** (`/app`):
   - Hydrate KPIs from inventory, sales, procurement stores.
   - Show warehouse selector default from settings.

### Decision points

| Decision | Outcomes |
|----------|----------|
| Already authenticated? | Redirect `/app` |
| MFA required? | `/2fa` vs `/app` |
| Session expired mid-flow? | `/session-expired` |
| No permission for redirect target? | `/access-denied` |

### Sequence

```mermaid
sequenceDiagram
  actor U as User
  participant L as Landing/Login
  participant A as authStore
  participant M as 2FA
  participant D as Dashboard

  U->>L: Open / or /login or /demo
  U->>L: Submit credentials / select persona
  L->>A: demoLogin / login
  alt mfaEnabled
    A-->>U: mfaPending
    U->>M: Enter OTP
    M->>A: verifyMfa(code)
    A-->>U: session verified
    U->>D: Navigate /app
  else no MFA
    A-->>U: session active
    U->>D: Navigate /app
  end
```

---

## 2. Product Create (SKU / Barcode / QR)

### Steps

1. Navigate `/app/products/new` (or command `create.product`).
2. Fill **core**: name, category, brand, UOM, product type (simple / variant / batch-tracked / serial-tracked).
3. **SKU**:
   - Manual entry **or** Generate (prefix from category + sequence).
   - ⚠ Unique SKU check against `productStore`.
4. **Barcode**:
   - Manual EAN/UPC/Code128 string **or** Generate.
   - Optional QR payload = SKU or product URL deep link.
5. Optional: tax category (HSN/SAC for GST), purchase/sale price (INR), reorder level, default warehouse.
6. Variants (if enabled): attribute matrix → generate variant SKUs/barcodes.
7. Submit → ✦ `productService.createProduct(payload)`.
8. ◆ Success → detail `/app/products/:id` + toast; optional “Print labels” → barcode module.
9. ⚠ Failure → field errors (duplicate SKU/barcode).

### Decision points

| Decision | Outcomes |
|----------|----------|
| Tracking mode | None / Batch / Serial / Both |
| Has variants? | Simple form vs variant matrix |
| Barcode collision? | Block save |
| Print labels now? | Stay on product vs `/app/barcode/labels` |

---

## 3. Stock Adjustment / Cycle Count / Reconciliation

### 3.1 Stock Adjustment

1. `/app/inventory/adjustments/new`.
2. Select warehouse + location + product (variant/batch/serial as required).
3. Choose reason: Damage, Found, Loss, Correction, Opening Balance, Quarantine move.
4. Enter qty delta (+/−) or set absolute count (UI converts to delta).
5. Attach note / optional photo URL (demo).
6. Submit → ✦ `inventoryService.adjustStock(…)`.
7. ✦ Writes `StockAdjustment` + `StockLedger` movement; updates `InventoryBalance`.
8. ⚠ Cannot drive available below zero unless reason allows write-off of reserved (normally blocked if reserved > resulting onHand).

### 3.2 Cycle Count

1. Create cycle count session: warehouse, optional zone/location scope, product filter.
2. Status: `Draft` → `In Progress` → `Pending Review` → `Posted` | `Cancelled`.
3. Counter enters counted qty per line.
4. System computes variance = counted − system onHand.
5. Reviewer approves variances → ✦ posts as adjustments (ledger `CYCLE_COUNT`).
6. ◆ Reject line → recount or exclude.

### 3.3 Reconciliation

1. From valuation or ledger discrepancies UI.
2. Select period + warehouse.
3. Compare expected vs onHand snapshots (demo seeded mismatches optional).
4. Generate adjustment draft for unresolved variances → user confirms post.

---

## 4. Multi-Warehouse Transfer (No Duplication · In-Transit)

### Business rules

- Stock **must not** exist as available in both source and destination simultaneously.
- On ship/dispatch: source **onHand** decreases; quantity moves to **in-transit** (tracked on transfer lines / transit balance bucket — not destination available).
- On receive: in-transit clears; destination **onHand** increases.
- Partial receive allowed; remaining stays in-transit until complete or cancelled (cancel only before ship, or reverse with adjustment policy).

### Steps

1. `/app/transfers/new` — select From WH, To WH (must differ), optional expected date, notes.
2. Add lines: product, qty, batch/serial if required, from location.
3. ◆ Validate available at source ≥ qty (available = onHand − reserved − damaged − quarantined; in-transit excluded from available).
4. Save as `Draft` → Submit → `Pending Approval` (if policy) → `Approved`.
5. **Pick / Dispatch** → status `In Transit`:
   - ✦ `transferService.dispatch(transferId)`
   - Ledger: `TRANSFER_OUT` at source; set line `inTransitQty`.
6. Destination **Receive** (partial or full):
   - ✦ `transferService.receive(transferId, receipts[])`
   - Ledger: `TRANSFER_IN` at destination; reduce in-transit.
7. When all lines fully received → `Completed`.
8. ⚠ Cancel only if not dispatched; after dispatch use reverse transfer or adjustment.

### Mermaid — Transfer flowchart

```mermaid
flowchart TD
  A[Create Transfer Draft] --> B{Source available OK?}
  B -->|No| B1[Block / reduce qty]
  B -->|Yes| C[Submit]
  C --> D{Approval required?}
  D -->|Yes| E[Pending Approval]
  E --> F{Approved?}
  F -->|No| X[Rejected / Cancelled]
  F -->|Yes| G[Approved]
  D -->|No| G
  G --> H[Dispatch / Ship]
  H --> I[In Transit<br/>Source onHand ↓ · inTransit ↑]
  I --> J[Receive at destination]
  J --> K{Partial?}
  K -->|Yes| L[TRANSFER_IN partial<br/>inTransit remains]
  L --> J
  K -->|No / final| M[Completed<br/>inTransit = 0 · Dest onHand ↑]
```

### Mermaid — Transfer sequence

```mermaid
sequenceDiagram
  actor W as Warehouse User
  participant UI as Transfers UI
  participant TS as transferService
  participant Inv as inventoryStore
  participant Led as StockLedger

  W->>UI: Create + submit transfer
  UI->>TS: createTransfer / submit
  TS->>Inv: validate available source
  W->>UI: Dispatch
  UI->>TS: dispatch(transferId)
  TS->>Inv: decrease source onHand
  TS->>Inv: increase inTransit on transfer
  TS->>Led: TRANSFER_OUT
  W->>UI: Receive qty
  UI->>TS: receive(transferId, lines)
  TS->>Inv: decrease inTransit
  TS->>Inv: increase dest onHand
  TS->>Led: TRANSFER_IN
```

---

## 5. Purchase Requisition → PO → Approval → GRN → Stock Increase

### Steps

1. **PR** `/app/procurement/requisitions/new`:
   - Requestor, needed-by date, lines (product, qty, suggested supplier).
   - Submit → `Submitted` → Manager approve → `Approved` | `Rejected`.
2. **Create PO** from approved PR (or standalone `/app/procurement/orders/new`):
   - Supplier, payment terms, GST treatment (CGST/SGST or IGST), warehouse for receipt.
   - Lines: product, qty, rate (INR), tax %.
   - Status `Draft`.
3. Submit PO → `Pending Approval` → ◆ Approve → `Approved` / `Ordered` (sent to supplier — simulated).
4. **GRN** `/app/procurement/receipts/new` linked to PO:
   - Select PO → open remaining qty lines.
   - Enter received qty (partial allowed), location, batch/serial capture if required.
   - Inspection: Accept / Quarantine / Reject (rejected does not increase sellable onHand).
5. ✦ `procurementService.receiveGoods(grnPayload)`:
   - Increase inventory for accepted qty.
   - Update PO line `receivedQty`.
   - Ledger `PURCHASE_RECEIPT`.
   - ◆ If all lines fully received → PO `Received`; else `Partially Received`.
6. Optional **Supplier Invoice** match to PO/GRN (3-way match demo flags).

### Decision points

| Decision | Outcomes |
|----------|----------|
| PR required before PO? | Settings flag |
| PO approval threshold? | Amount-based (INR) |
| Partial GRN? | Yes — remaining open |
| QC fail? | Quarantine / reject qty |

### Mermaid — PO / GRN sequence

```mermaid
sequenceDiagram
  actor P as Procurement
  actor M as Approver
  actor W as Warehouse
  participant Svc as procurementService
  participant Inv as Inventory

  P->>Svc: createPR / approvePR
  P->>Svc: createPO from PR
  P->>Svc: submitPO
  M->>Svc: approvePO
  Note over Svc: Status Ordered
  W->>Svc: createGRN partial/complete
  Svc->>Inv: onHand += accepted qty
  Svc-->>P: PO Partially Received / Received
```

### Mermaid — PO flowchart

```mermaid
flowchart TD
  PR[Purchase Requisition] --> PRA{Approved?}
  PRA -->|No| PRX[Rejected]
  PRA -->|Yes| PO[Create PO Draft]
  PO --> POS[Submit PO]
  POS --> POA{Approved?}
  POA -->|No| POX[Rejected]
  POA -->|Yes| ORD[Ordered]
  ORD --> GRN[Create GRN]
  GRN --> QC{Inspection}
  QC -->|Accept| STK[Stock onHand ↑]
  QC -->|Quarantine| Q[Quarantined qty ↑]
  QC -->|Reject| RJ[No stock increase]
  STK --> REM{Remaining PO qty?}
  Q --> REM
  RJ --> REM
  REM -->|Yes| GRN
  REM -->|No| DONE[PO Received]
```

---

## 6. Sales Order → Reserve → Pick → Pack → Ship → Deliver

### Steps

1. `/app/sales/orders/new` — customer, billing/shipping address (India states for GST), lines, promised date.
2. Save `Draft` → Confirm → `Confirmed`.
3. **Reserve** stock:
   - ✦ `salesService.reserveOrder(soId)`
   - Creates `StockReservation`; available decreases; onHand unchanged.
   - ◆ Insufficient available → backorder lines or block (per settings).
4. **Pick** — allocate locations/batches/serials; status `Picking` → `Picked`.
5. **Pack** — package details; status `Packed`.
6. **Ship** — create `Shipment`, carrier mock, tracking #:
   - ✦ `salesService.shipOrder(soId, shipmentPayload)`
   - Consume reservations; onHand ↓; ledger `SALES_ISSUE`.
   - Status `Shipped`.
7. **Deliver** — mark delivered (demo proof); status `Delivered`.
8. Optional auto-create **Invoice** (GST invoice) + payment recording later.

### Decision points

| Decision | Outcomes |
|----------|----------|
| Soft vs hard allocation | Soft reserve vs location pick |
| Partial ship? | Allowed if settings.enablePartialShip |
| Cancel after reserve? | Release reservations |
| Serial/batch required? | Must scan/select before ship |

### Mermaid — SO sequence

```mermaid
sequenceDiagram
  actor S as Sales
  actor W as Warehouse
  participant Svc as salesService
  participant Inv as Inventory
  participant Fin as financeStore

  S->>Svc: createSO / confirm
  S->>Svc: reserveOrder
  Svc->>Inv: reserved += qty
  W->>Svc: pick / pack
  W->>Svc: shipOrder
  Svc->>Inv: release reservation
  Svc->>Inv: onHand -= qty
  Note over Svc: Ledger SALES_ISSUE
  W->>Svc: markDelivered
  opt Auto invoice
    Svc->>Fin: createInvoice GST
  end
```

### Mermaid — SO flowchart

```mermaid
flowchart TD
  A[SO Draft] --> B[Confirmed]
  B --> C{Reserve stock}
  C -->|Fail| C1[Backorder / Block]
  C -->|OK| D[Reserved]
  D --> E[Picking]
  E --> F[Picked]
  F --> G[Packed]
  G --> H[Ship]
  H --> I[onHand ↓ · Shipped]
  I --> J[Delivered]
  J --> K[Invoice / Payment optional]
```

---

## 7. Customer / Supplier Returns with Inspection Dispositions

### 7.1 Customer Return (RMA)

1. `/app/returns/new` type=`Customer`.
2. Link SO/Shipment/Invoice; select lines + qty; reason (Damaged, Wrong item, Excess, Quality).
3. Status `Requested` → Approve → `Authorized`.
4. Receive return goods → **Inspection disposition** per line:
   - **Restock** → onHand ↑ (sellable)
   - **Damaged** → damaged ↑
   - **Quarantine** → quarantined ↑
   - **Scrap** → ledger write-off, no sellable increase
5. ✦ `returnsService.processCustomerReturn(…)` + ledger `SALES_RETURN` / `SCRAP`.
6. Optional credit note / refund payment record.

### 7.2 Supplier Return

1. Type=`Supplier`; link PO/GRN.
2. Inspection may occur before ship-back.
3. On ship to supplier: onHand/quarantine ↓; ledger `PURCHASE_RETURN`.
4. Expect debit note / supplier credit (finance demo).

### Decision points

| Disposition | Stock effect |
|-------------|--------------|
| Restock | onHand + |
| Damaged | damaged + |
| Quarantine | quarantined + |
| Scrap | ledger only / onHand − if already received |

---

## 8. Barcode Scan Simulation Workflows

### Console (`/app/barcode`)

1. Select **mode**: Identify | Receive (GRN) | Pick (SO) | Transfer dispatch/receive | Adjustment | Cycle count.
2. “Scan” via:
   - Keyboard wedge input (Enter-terminated)
   - Click simulate from product barcode list
   - Camera mock (optional file/QR decode stub)
3. Resolve barcode → Product / Variant / Serial / Location label.
4. Mode-specific action:
   - **Identify** — show entity card
   - **Receive** — increment GRN line qty
   - **Pick** — confirm pick line + serial
   - **Transfer** — confirm line move
5. Sound/toast feedback; scan history persisted in session list.
6. ⚠ Unknown barcode → error state; allow bind to product (permission).

### Label workflow

1. Select products/variants → quantity of labels.
2. Generate PDF mock (client) or download SVG sheet.
3. Mark print job in `/app/barcode/labels` history.

---

## 9. Batch / Serial Traceability & Recall

### Batch

1. Batches created on GRN or manufacturing-in (demo receipt).
2. Fields: batchNumber, productId, mfgDate, expiryDate, supplierId.
3. Trace: ledger filter by batchId → show receipts, transfers, issues, returns.
4. **Recall**:
   - User starts recall for batchId.
   - System lists onHand locations, open reservations, shipped SOs with that batch.
   - Actions: quarantine remaining onHand; flag shipments; create return tasks (demo checklist).
   - Audit log `BATCH_RECALL_STARTED`.

### Serial

1. Unique serialNumber per product; statuses: `Available`, `Reserved`, `Shipped`, `Returned`, `Scrapped`, `Quarantined`.
2. Scan-mandatory for serial-tracked products on ship/receive.
3. Trace timeline: birth (GRN) → transfers → SO → return.
4. Recall by serial list or by batch containing serials.

---

## 10. Valuation View (FIFO / Weighted Average Simulation)

### Steps

1. `/app/inventory/valuation`.
2. Select warehouse (or all), as-of date, method: **FIFO** | **Weighted Average**.
3. ✦ `inventoryService.computeValuation({ method, asOf, warehouseId })`:
   - Reads purchase/receipt ledger layers with unit cost (INR).
   - FIFO: consume oldest layers for issues; remaining layers × qty = value.
   - W.Avg: running average cost on receipts; issues at average.
4. Display per-SKU: qty onHand, unit cost, total value, method used.
5. Optional export (see §11).
6. Note in UI: **Illustrative simulation** — not statutory accounting.

### Decision points

| Method | When to use (demo copy) |
|--------|-------------------------|
| FIFO | Batch-sensitive / expiry-aligned narrative |
| Weighted Average | Simplified continuous costing |

---

## 11. Report Generate + CSV / XLSX / PDF Export

### Steps

1. `/app/reports` — pick report: Stock on Hand, Movement Ledger, PO Status, SO Fulfillment, GST Summary (demo), Expiry, Transfers In-Transit.
2. Set parameters: date range, warehouse, category, status.
3. **Run** → tabular preview in-app.
4. **Export**:
   - CSV — client stringify
   - XLSX — SheetJS (or equivalent) client workbook
   - PDF — print-friendly route / jsPDF / browser print
5. Record export meta in local export history (`reports/exports`).
6. ⚠ Large datasets: chunk / warn; demo caps rows.

---

## 12. Demo Data Reset

### Steps

1. Admin → `/app/settings/demo`.
2. Warning: destroys current local persisted state (except optional UI prefs).
3. Confirm typed phrase `RESET` (or checkbox + confirm dialog).
4. ✦ `demoService.resetAll()`:
   - Clears persisted Zustand keys for domain stores.
   - Re-seeds canonical demo dataset.
   - Re-applies current theme preference if preserved.
5. Soft logout or re-login as same persona; navigate `/app`.
6. Audit event `DEMO_RESET` if audit store re-seeded after.

---

## 13. Unauthorized Access

### Steps

1. User navigates to route lacking permission (manual URL or stale bookmark).
2. `RequirePermission` guard fails.
3. Navigate `/access-denied?from=<encoded path>&perm=<permissionKey>`.
4. Page shows reason, requested path, CTA:
   - Go to Overview
   - Switch demo user (if demo mode)
   - Contact admin (mailto stub)
5. Direct API-like service calls from UI must also throw `ForbiddenError` → toast + optional redirect.
6. Menu never showed the link; guard is still mandatory.

### Session expired variant

1. Idle timer or hard expiry on session.
2. Next navigation / mutation → `/session-expired`.
3. Clear sensitive auth fields; keep `redirect` for post-login.

---

## 14. Cross-Flow Invariants

| Invariant | Rule |
|-----------|------|
| No double stock | Transfers use in-transit; never add dest before removing source availability |
| Available formula | `available = onHand − reserved − damaged − quarantined` |
| In-transit | Not in `available`; tracked on transfer until receive |
| Reservations | SO reserve does not reduce onHand until ship |
| Ledger completeness | Every qty change posts a `StockLedger` row |
| GST display | Amounts INR; invoices show CGST/SGST or IGST per place of supply |
| RBAC | Services check permissions, not only UI |

---

## 15. Flow Acceptance Checklist

- [ ] Auth/MFA/demo path reaches dashboard with correct persona.
- [ ] Product create enforces unique SKU/barcode.
- [ ] Adjustments and cycle counts post ledger + balance updates.
- [ ] Transfer dispatch/receive never duplicates available stock.
- [ ] Partial GRN and partial transfer receive work.
- [ ] SO reserve → ship deducts correctly; cancel releases reserve.
- [ ] Return dispositions map to correct buckets.
- [ ] Barcode modes drive the same services as forms.
- [ ] Batch/serial recall lists touch points.
- [ ] Valuation FIFO vs W.Avg produce distinct demo outputs.
- [ ] Exports download without server.
- [ ] Demo reset restores seed; unauthorized routes hit access denied.

---

## Related Documents

- [06 — Information Architecture](./06-information-architecture.md)
- [08 — Database and Data Model](./08-database-and-data-model.md)
- [09 — Zustand State Management](./09-zustand-state-management.md)
- [10 — UI/UX Design System](./10-ui-ux-design-system.md)
