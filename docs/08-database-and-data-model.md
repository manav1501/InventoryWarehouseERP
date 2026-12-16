# 08 — Database and Data Model

**Product:** STOCKFLOW ERP  
**Important:** This is a **conceptual data model for Zustand-persisted client state**, not a real database. Entities live in normalized (or semi-normalized) collections inside stores and are treated as the system of record for the demo ERP.

**Currency / tax context:** INR · GST (CGST/SGST/IGST) · Indian addresses (state codes)

---

## 1. ID Strategy

| Rule | Detail |
|------|--------|
| Primary keys | String IDs using **cuid** (preferred) or **uuid** v4 |
| Generation | `createId()` in `lib/id.ts` at entity creation time |
| Human codes | Separate fields: `sku`, `number` (e.g. `PO-2026-00042`) — not PKs |
| Foreign keys | Store referenced entity string ID; no DB-level constraints — enforce in services |
| Stability | IDs never reused after soft-delete |

**Number sequences** (client-side counters in `settingsStore` or dedicated `sequenceStore`):
- `PO`, `SO`, `TR`, `GRN`, `PR`, `INV`, `CN`, `ADJ`, `RMA` + year + zero-padded sequence.

---

## 2. Soft Delete

| Entity group | Soft delete? | Field |
|--------------|--------------|-------|
| Master data (Product, Customer, Supplier, Warehouse, User, Category, Brand, Location) | Yes | `deletedAt: string \| null` (ISO) |
| Transactional docs (PO, SO, Transfer, GRN, Invoice) | Prefer status `Cancelled`; optional `deletedAt` for draft-only purge | |
| Ledger / Audit | **No hard or soft delete** in UI; immutable | |
| Sessions | Hard remove on logout / expiry | |

Selectors default to `deletedAt == null`. Admin “Show archived” toggles include soft-deleted masters.

---

## 3. Stock Calculation Rules

### 3.1 Balance buckets (per Product/Variant × Warehouse × Location × optional Batch)

| Field | Meaning |
|-------|---------|
| `onHand` | Physically present at location |
| `reserved` | Allocated to open SOs / picks (not yet shipped) |
| `damaged` | Unsellable damaged stock still on site |
| `quarantined` | Held for QC / recall |
| `inTransit` | **Not stored on destination balance as available.** Tracked on `TransferLine.inTransitQty` (and optionally a virtual transit warehouse). |

### 3.2 Available to promise

```
available = onHand - reserved - damaged - quarantined
```

**Clarifications**
- `available` must never be used as a persisted field of truth; derive in selectors/services.
- **In-transit** qty has left the source `onHand` and is **not** part of destination `onHand` until receive.
- In-transit is **not** subtracted again in `available` at source (already removed from `onHand` on dispatch).
- Damaged / quarantined remain in `onHand` **or** are modeled as subsets: **choose one**. STOCKFLOW standard:

**STOCKFLOW standard (explicit):**
- `onHand` = all physical units at location including damaged & quarantined.
- `damaged` and `quarantined` are **allocations of onHand**.
- Therefore: `available = onHand - reserved - damaged - quarantined`.
- Invariant: `reserved + damaged + quarantined ≤ onHand`.

### 3.3 Inventory ledger movement types

| `movementType` | Qty sign convention | Typical trigger |
|----------------|---------------------|-----------------|
| `OPENING_BALANCE` | + | Seed / opening |
| `PURCHASE_RECEIPT` | + | GRN accept |
| `PURCHASE_RETURN` | − | Supplier return ship |
| `SALES_ISSUE` | − | SO ship |
| `SALES_RETURN` | + | Customer return restock |
| `TRANSFER_OUT` | − | Transfer dispatch |
| `TRANSFER_IN` | + | Transfer receive |
| `ADJUSTMENT` | +/− | Manual adjustment |
| `CYCLE_COUNT` | +/− | Posted count variance |
| `DAMAGE` | 0 onHand net or − available | Move to damaged bucket / write-off |
| `QUARANTINE` | bucket reclass | QC / recall |
| `RELEASE_QUARANTINE` | bucket reclass | QC pass |
| `SCRAP` | − | Destroy |
| `RESERVE` | reservation only | SO reserve (ledger optional / `StockReservation` table) |
| `RELEASE_RESERVE` | reservation only | Cancel / before ship |
| `PRODUCTION_IN` / `PRODUCTION_OUT` | +/− | Future / stub |

Each `StockLedger` row is immutable and references `productId`, optional `variantId`, `warehouseId`, `locationId`, `batchId`, `serialId`, `qty`, `unitCost`, `referenceType`, `referenceId`.

---

## 4. Entity Relationship Overview

```mermaid
erDiagram
  User ||--o{ Session : has
  Role ||--o{ User : assigned
  Role ||--o{ Permission : grants
  Product }o--|| Category : in
  Product }o--o| Brand : has
  Product }o--|| UOM : measured
  Product ||--o{ Variant : has
  Warehouse ||--o{ Zone : contains
  Zone ||--o{ Location : contains
  Product ||--o{ InventoryBalance : stocked
  Warehouse ||--o{ InventoryBalance : at
  Location ||--o{ InventoryBalance : at
  InventoryBalance ||--o{ StockReservation : reserves
  Product ||--o{ StockLedger : movements
  Supplier ||--o{ PurchaseOrder : supplies
  PurchaseRequisition ||--o{ PurchaseOrder : may_create
  PurchaseOrder ||--o{ POLine : lines
  PurchaseOrder ||--o{ GoodsReceipt : receives
  PurchaseOrder ||--o{ SupplierInvoice : billed
  Customer ||--o{ SalesOrder : buys
  SalesOrder ||--o{ SOLine : lines
  SalesOrder ||--o{ Shipment : ships
  SalesOrder ||--o{ Invoice : invoices
  Invoice ||--o{ PaymentRecord : pays
  Transfer ||--o{ TransferLine : lines
  Product ||--o{ Batch : lots
  Product ||--o{ SerialNumber : units
  Return }o--o| SalesOrder : from
  Return }o--o| PurchaseOrder : to_supplier
```

---

## 5. Entity Catalog

Types use TypeScript-oriented names. Dates are ISO-8601 strings. Money is `number` INR (store paise as integer **optional**; demo may use decimal rupees with 2-dp rounding in services).

### 5.1 User

| Field | Type | Notes |
|-------|------|-------|
| id | string | PK |
| email | string | unique |
| name | string | |
| passwordHash | string | **demo only**; never expose to UI selectors; do not log |
| roleId | string | FK → Role |
| warehouseIds | string[] | optional scope |
| mfaEnabled | boolean | |
| mfaSecret | string \| null | demo; do not persist in plain form if avoidable |
| status | `active` \| `inactive` \| `invited` | |
| lastLoginAt | string \| null | |
| createdAt, updatedAt | string | |
| deletedAt | string \| null | soft |

**Indexes (search):** email, name, roleId, status

---

### 5.2 Role

| Field | Type | Notes |
|-------|------|-------|
| id | string | PK |
| key | string | `admin`, `warehouse_manager`, … unique |
| name | string | |
| description | string | |
| permissionKeys | string[] | denormalized for speed |
| createdAt, updatedAt | string | |

---

### 5.3 Permission

| Field | Type | Notes |
|-------|------|-------|
| id | string | PK |
| key | string | e.g. `procurement.approve` unique |
| module | string | |
| description | string | |

---

### 5.4 Session

| Field | Type | Notes |
|-------|------|-------|
| id | string | PK |
| userId | string | FK → User |
| token | string | opaque demo token |
| mfaVerified | boolean | |
| expiresAt | string | |
| createdAt | string | |
| userAgent | string \| null | optional |

**Persist:** session token + userId + expiry; **never** password.

---

### 5.5 Product

| Field | Type | Notes |
|-------|------|-------|
| id | string | PK |
| sku | string | unique |
| name | string | |
| description | string | |
| categoryId | string \| null | FK |
| brandId | string \| null | FK |
| uomId | string | FK |
| barcode | string \| null | unique if set |
| qrPayload | string \| null | |
| hsnCode | string \| null | GST HSN |
| taxCategoryId | string \| null | |
| tracking | `none` \| `batch` \| `serial` \| `batch_serial` | |
| hasVariants | boolean | |
| purchasePrice | number | INR default |
| salePrice | number | INR default |
| reorderLevel | number | |
| reorderQty | number | |
| status | `active` \| `inactive` \| `discontinued` | |
| imageUrl | string \| null | |
| createdAt, updatedAt, deletedAt | string \| null | |

**Indexes:** sku, name, barcode, categoryId, brandId, status

---

### 5.6 Category

| Field | Type | Notes |
|-------|------|-------|
| id | string | PK |
| name | string | |
| parentId | string \| null | tree |
| code | string \| null | |
| deletedAt | string \| null | |

---

### 5.7 Brand

| Field | Type | Notes |
|-------|------|-------|
| id | string | PK |
| name | string | unique |
| deletedAt | string \| null | |

---

### 5.8 UOM (Unit of Measure)

| Field | Type | Notes |
|-------|------|-------|
| id | string | PK |
| code | string | `pcs`, `kg`, `m`, `box` |
| name | string | |
| precision | number | decimal places |

---

### 5.9 Variant

| Field | Type | Notes |
|-------|------|-------|
| id | string | PK |
| productId | string | FK |
| sku | string | unique |
| barcode | string \| null | |
| attributes | Record<string, string> | e.g. `{ size, color }` |
| purchasePrice | number \| null | override |
| salePrice | number \| null | |
| status | `active` \| `inactive` | |
| deletedAt | string \| null | |

**Indexes:** productId, sku, barcode

---

### 5.10 Warehouse

| Field | Type | Notes |
|-------|------|-------|
| id | string | PK |
| code | string | unique |
| name | string | |
| type | `main` \| `transit` \| `quarantine` \| `retail` | transit WH optional |
| addressLine1, addressLine2 | string | |
| city | string | |
| stateCode | string | IN state |
| pincode | string | |
| gstin | string \| null | if registered place |
| isActive | boolean | |
| deletedAt | string \| null | |

---

### 5.11 Zone

| Field | Type | Notes |
|-------|------|-------|
| id | string | PK |
| warehouseId | string | FK |
| code | string | |
| name | string | |
| type | `receiving` \| `storage` \| `picking` \| `shipping` \| `quarantine` | |

---

### 5.12 Location (aisle / rack / shelf / bin)

| Field | Type | Notes |
|-------|------|-------|
| id | string | PK |
| warehouseId | string | FK |
| zoneId | string \| null | FK |
| code | string | unique per WH e.g. `A-01-02-03` |
| aisle | string \| null | |
| rack | string \| null | |
| shelf | string \| null | |
| bin | string \| null | |
| pathLabel | string | denormalized display |
| isPickable | boolean | |
| deletedAt | string \| null | |

**Indexes:** warehouseId, code, zoneId

---

### 5.13 InventoryBalance

| Field | Type | Notes |
|-------|------|-------|
| id | string | PK |
| productId | string | FK |
| variantId | string \| null | FK |
| warehouseId | string | FK |
| locationId | string | FK |
| batchId | string \| null | FK |
| onHand | number | |
| reserved | number | |
| damaged | number | |
| quarantined | number | |
| updatedAt | string | |

**Unique key:** `(productId, variantId, warehouseId, locationId, batchId)`  
**Indexes:** productId, warehouseId, locationId, batchId

---

### 5.14 StockReservation

| Field | Type | Notes |
|-------|------|-------|
| id | string | PK |
| productId | string | |
| variantId | string \| null | |
| warehouseId | string | |
| locationId | string \| null | soft vs hard |
| batchId | string \| null | |
| serialId | string \| null | |
| qty | number | |
| referenceType | `sales_order` | |
| referenceId | string | SO id |
| status | `active` \| `released` \| `consumed` | |
| createdAt, updatedAt | string | |

---

### 5.15 StockLedger

| Field | Type | Notes |
|-------|------|-------|
| id | string | PK |
| occurredAt | string | |
| movementType | string | see §3.3 |
| productId | string | |
| variantId | string \| null | |
| warehouseId | string | |
| locationId | string \| null | |
| batchId | string \| null | |
| serialId | string \| null | |
| qty | number | signed |
| unitCost | number \| null | INR |
| balanceAfter | number \| null | optional onHand after |
| referenceType | string | `po`, `grn`, `so`, `transfer`, … |
| referenceId | string | |
| note | string \| null | |
| actorUserId | string \| null | |

**Indexes:** productId+occurredAt, warehouseId, referenceType+referenceId, batchId, movementType  
**Immutable**

---

### 5.16 StockAdjustment

| Field | Type | Notes |
|-------|------|-------|
| id | string | PK |
| number | string | ADJ-… |
| warehouseId | string | |
| status | `draft` \| `posted` \| `cancelled` | |
| reason | `damage` \| `found` \| `loss` \| `correction` \| `opening` \| `quarantine` \| `cycle_count` | |
| lines | AdjustmentLine[] | or separate entity |
| notes | string \| null | |
| postedAt | string \| null | |
| createdBy | string | |
| createdAt, updatedAt | string | |

**AdjustmentLine:** productId, variantId?, locationId, batchId?, serialId?, qtyDelta, unitCost?

---

### 5.17 Transfer

| Field | Type | Notes |
|-------|------|-------|
| id | string | PK |
| number | string | TR-… |
| fromWarehouseId | string | |
| toWarehouseId | string | |
| status | `draft` \| `pending_approval` \| `approved` \| `in_transit` \| `partially_received` \| `completed` \| `cancelled` \| `rejected` | |
| requestedBy | string | |
| approvedBy | string \| null | |
| shippedAt | string \| null | |
| completedAt | string \| null | |
| notes | string \| null | |
| createdAt, updatedAt | string | |

---

### 5.18 TransferLine

| Field | Type | Notes |
|-------|------|-------|
| id | string | PK |
| transferId | string | FK |
| productId | string | |
| variantId | string \| null | |
| fromLocationId | string \| null | |
| toLocationId | string \| null | set on receive |
| batchId | string \| null | |
| serialIds | string[] | |
| qtyOrdered | number | |
| qtyShipped | number | |
| qtyReceived | number | |
| inTransitQty | number | `qtyShipped - qtyReceived` |

---

### 5.19 Supplier

| Field | Type | Notes |
|-------|------|-------|
| id | string | PK |
| code | string | unique |
| name | string | |
| gstin | string \| null | |
| email, phone | string \| null | |
| address… stateCode, pincode | string | |
| paymentTermsDays | number | |
| status | `active` \| `inactive` | |
| deletedAt | string \| null | |

**Indexes:** name, gstin, code

---

### 5.20 PurchaseRequisition

| Field | Type | Notes |
|-------|------|-------|
| id | string | PK |
| number | string | PR-… |
| status | `draft` \| `submitted` \| `approved` \| `rejected` \| `converted` \| `cancelled` | |
| requestorId | string | |
| neededBy | string \| null | |
| lines | PRLine[] | productId, qty, suggestedSupplierId? |
| approvedBy | string \| null | |
| createdAt, updatedAt | string | |

---

### 5.21 PurchaseOrder

| Field | Type | Notes |
|-------|------|-------|
| id | string | PK |
| number | string | PO-… |
| supplierId | string | FK |
| warehouseId | string | expected receipt WH |
| requisitionId | string \| null | |
| status | `draft` \| `pending_approval` \| `approved` \| `ordered` \| `partially_received` \| `received` \| `cancelled` \| `rejected` | |
| orderDate | string | |
| expectedDate | string \| null | |
| currency | `INR` | |
| placeOfSupply | string | state code |
| taxMode | `cgst_sgst` \| `igst` | |
| subtotal, taxTotal, grandTotal | number | |
| notes | string \| null | |
| createdBy, approvedBy | string \| null | |
| createdAt, updatedAt | string | |

---

### 5.22 POLine

| Field | Type | Notes |
|-------|------|-------|
| id | string | PK |
| purchaseOrderId | string | |
| productId | string | |
| variantId | string \| null | |
| description | string | |
| qtyOrdered | number | |
| qtyReceived | number | |
| unitPrice | number | |
| taxPercent | number | |
| lineTotal | number | |
| hsnCode | string \| null | |

---

### 5.23 GoodsReceipt (GRN)

| Field | Type | Notes |
|-------|------|-------|
| id | string | PK |
| number | string | GRN-… |
| purchaseOrderId | string | |
| warehouseId | string | |
| status | `draft` \| `posted` \| `cancelled` | |
| receivedAt | string | |
| lines | GRNLine[] | |
| receivedBy | string | |
| createdAt, updatedAt | string | |

**GRNLine:** poLineId, productId, qtyReceived, qtyAccepted, qtyQuarantined, qtyRejected, locationId, batchId?, serialIds[], unitCost

---

### 5.24 SupplierInvoice

| Field | Type | Notes |
|-------|------|-------|
| id | string | PK |
| number | string | supplier’s invoice # |
| supplierId | string | |
| purchaseOrderId | string \| null | |
| goodsReceiptIds | string[] | |
| status | `draft` \| `matched` \| `discrepancy` \| `paid` \| `cancelled` | |
| invoiceDate | string | |
| subtotal, taxTotal, grandTotal | number | |
| matchFlags | string[] | 3-way match demo |

---

### 5.25 Customer

| Field | Type | Notes |
|-------|------|-------|
| id | string | PK |
| code | string | unique |
| name | string | |
| gstin | string \| null | |
| email, phone | string \| null | |
| billingAddress, shippingAddress | Address | |
| stateCode | string | |
| creditLimit | number \| null | |
| status | `active` \| `inactive` | |
| deletedAt | string \| null | |

**Address:** line1, line2, city, stateCode, pincode, country=`IN`

---

### 5.26 SalesOrder

| Field | Type | Notes |
|-------|------|-------|
| id | string | PK |
| number | string | SO-… |
| customerId | string | |
| warehouseId | string | fulfill from |
| status | `draft` \| `confirmed` \| `reserved` \| `picking` \| `picked` \| `packed` \| `partially_shipped` \| `shipped` \| `delivered` \| `cancelled` \| `closed` | |
| orderDate | string | |
| promisedDate | string \| null | |
| placeOfSupply | string | |
| taxMode | `cgst_sgst` \| `igst` | |
| subtotal, taxTotal, grandTotal | number | |
| reservationIds | string[] | |
| createdBy | string | |
| createdAt, updatedAt | string | |

---

### 5.27 SOLine

| Field | Type | Notes |
|-------|------|-------|
| id | string | PK |
| salesOrderId | string | |
| productId | string | |
| variantId | string \| null | |
| qtyOrdered | number | |
| qtyReserved | number | |
| qtyShipped | number | |
| unitPrice | number | |
| taxPercent | number | |
| lineTotal | number | |
| hsnCode | string \| null | |

---

### 5.28 Shipment

| Field | Type | Notes |
|-------|------|-------|
| id | string | PK |
| number | string | |
| salesOrderId | string | |
| status | `draft` \| `shipped` \| `in_transit` \| `delivered` \| `cancelled` | |
| carrier | string \| null | |
| trackingNumber | string \| null | |
| shippedAt | string \| null | |
| deliveredAt | string \| null | |
| lines | ShipmentLine[] | soLineId, qty, batchId?, serialIds[] |

---

### 5.29 Return

| Field | Type | Notes |
|-------|------|-------|
| id | string | PK |
| number | string | RMA-… |
| type | `customer` \| `supplier` | |
| status | `requested` \| `authorized` \| `received` \| `inspecting` \| `closed` \| `cancelled` | |
| customerId | string \| null | |
| supplierId | string \| null | |
| salesOrderId | string \| null | |
| purchaseOrderId | string \| null | |
| lines | ReturnLine[] | |
| createdAt, updatedAt | string | |

**ReturnLine:** productId, qty, reason, disposition `restock` \| `damaged` \| `quarantine` \| `scrap`, locationId?

---

### 5.30 Batch

| Field | Type | Notes |
|-------|------|-------|
| id | string | PK |
| batchNumber | string | unique per product |
| productId | string | |
| supplierId | string \| null | |
| mfgDate | string \| null | |
| expiryDate | string \| null | |
| status | `active` \| `expired` \| `recalled` \| `closed` | |
| createdAt | string | |

**Indexes:** batchNumber, productId, expiryDate, status

---

### 5.31 SerialNumber

| Field | Type | Notes |
|-------|------|-------|
| id | string | PK |
| serialNumber | string | unique per product |
| productId | string | |
| variantId | string \| null | |
| batchId | string \| null | |
| warehouseId | string \| null | |
| locationId | string \| null | |
| status | `available` \| `reserved` \| `shipped` \| `returned` \| `scrapped` \| `quarantined` \| `in_transit` | |
| currentReferenceType | string \| null | |
| currentReferenceId | string \| null | |
| history | SerialEvent[] | optional embedded timeline |
| createdAt, updatedAt | string | |

**Indexes:** serialNumber, productId, status, batchId

---

### 5.32 Notification

| Field | Type | Notes |
|-------|------|-------|
| id | string | PK |
| userId | string \| `*` | broadcast |
| type | string | `low_stock`, `approval`, `expiry`, `recall`, … |
| title | string | |
| body | string | |
| href | string \| null | deep link |
| readAt | string \| null | |
| createdAt | string | |

---

### 5.33 AuditLog

| Field | Type | Notes |
|-------|------|-------|
| id | string | PK |
| occurredAt | string | |
| actorUserId | string \| null | |
| action | string | `CREATE`, `UPDATE`, `DELETE`, `APPROVE`, `LOGIN`, `DEMO_RESET`, … |
| entityType | string | |
| entityId | string \| null | |
| before | unknown \| null | snapshot snippet |
| after | unknown \| null | |
| ip | string \| null | demo |
| meta | Record<string, unknown> \| null | |

**Immutable · Indexes:** occurredAt, actorUserId, entityType+entityId, action

---

### 5.34 Settings (app-level key/value + structured)

| Field | Type | Notes |
|-------|------|-------|
| id | string | singleton `app_settings` |
| defaultWarehouseId | string \| null | |
| reservationMode | `soft` \| `hard` | |
| partialShipEnabled | boolean | |
| partialReceiveEnabled | boolean | |
| poApprovalThresholdInr | number | |
| valuationMethodDefault | `fifo` \| `weighted_average` | |
| lowStockNotify | boolean | |
| sessionIdleMinutes | number | |
| dateFormat | string | |
| density | `comfortable` \| `compact` | |
| theme | `light` \| `dark` \| `system` | |
| updatedAt | string | |

---

### 5.35 CompanyProfile

| Field | Type | Notes |
|-------|------|-------|
| id | string | singleton |
| legalName | string | |
| tradeName | string | STOCKFLOW demo co. |
| gstin | string | |
| pan | string \| null | |
| address… | Address | |
| stateCode | string | |
| logoUrl | string \| null | |
| invoiceFooter | string \| null | |
| financialYearStartMonth | number | e.g. 4 for Apr |

---

### 5.36 TaxConfig

| Field | Type | Notes |
|-------|------|-------|
| id | string | PK |
| name | string | e.g. GST 18% |
| hsnCode | string \| null | |
| cgstRate | number | |
| sgstRate | number | |
| igstRate | number | |
| cessRate | number | 0 default |
| isActive | boolean | |

Place-of-supply logic: same state as company → CGST+SGST; else IGST.

---

### 5.37 Invoice (Sales)

| Field | Type | Notes |
|-------|------|-------|
| id | string | PK |
| number | string | INV-… |
| customerId | string | |
| salesOrderId | string \| null | |
| shipmentId | string \| null | |
| status | `draft` \| `posted` \| `paid` \| `partially_paid` \| `void` | |
| invoiceDate | string | |
| dueDate | string \| null | |
| placeOfSupply | string | |
| taxMode | `cgst_sgst` \| `igst` | |
| lines | InvoiceLine[] | |
| subtotal, cgst, sgst, igst, grandTotal | number | |
| createdAt, updatedAt | string | |

---

### 5.38 PaymentRecord

| Field | Type | Notes |
|-------|------|-------|
| id | string | PK |
| direction | `inbound` \| `outbound` | customer payment vs supplier payment |
| partyType | `customer` \| `supplier` | |
| partyId | string | |
| invoiceId | string \| null | sales invoice |
| supplierInvoiceId | string \| null | |
| amount | number | INR |
| method | `upi` \| `neft` \| `rtgs` \| `cheque` \| `cash` \| `card` \| `other` | |
| reference | string \| null | UTR etc. |
| paidAt | string | |
| status | `recorded` \| `void` | |
| createdAt | string | |

---

## 6. Suggested Search Indexes (Client)

Implement via Maps / Fuse.js / MiniSearch over persisted collections:

| Index name | Fields |
|------------|--------|
| products | sku, name, barcode |
| partners | customer/supplier name, gstin, code |
| documents | PO/SO/TR/GRN/INV numbers |
| trace | batchNumber, serialNumber |
| locations | code, pathLabel, warehouseId |

---

## 7. Cross-Entity Invariants (Enforced in Services)

1. Cannot reserve more than `available`.
2. Cannot dispatch transfer more than source `available` (+ already reserved for that transfer if pre-allocated).
3. `TransferLine.inTransitQty === qtyShipped - qtyReceived`.
4. Serial status transitions must match document events.
5. Soft-deleted products cannot be added to new documents.
6. Ledger rows are append-only.
7. GST tax mode consistent with company state vs party state.

---

## 8. Seed Data Expectations

Demo seed should include: multiple warehouses with zones/locations, products (batch + serial examples), open/partial PO & SO, one in-transit transfer, low-stock notifications, FY-aligned invoices, GST tax configs (5/12/18/28).

---

## Related Documents

- [06 — Information Architecture](./06-information-architecture.md)
- [07 — User Flows and Workflows](./07-user-flows-and-workflows.md)
- [09 — Zustand State Management](./09-zustand-state-management.md)
- [10 — UI/UX Design System](./10-ui-ux-design-system.md)
