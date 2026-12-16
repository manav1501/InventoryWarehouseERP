# 14 — Validation and Business Rules

| Attribute | Value |
|-----------|-------|
| **Product** | STOCKFLOW ERP |
| **Tagline** | Intelligent Inventory. Seamless Operations. |
| **Document** | 14 — Validation and Business Rules |
| **Version** | 1.0 |
| **Status** | Implementation-ready |
| **Scope** | Zod schemas · field rules · stock/document workflows · confirmations |

Cross-references: [03 FR](./03-functional-requirements.md) · [04 Modules](./04-modules-and-feature-breakdown.md) · [08 Data model](./08-database-and-data-model.md) · [07 Flows](./07-user-flows-and-workflows.md) · [05 RBAC](./05-user-roles-and-permissions.md)

---

## 1. Validation Architecture

```
UI Form (RHF)
  → Zod schema (resolver)          // field-level
  → domainService.action(input)    // business rules + RBAC
    → assert invariants
    → mutate stores transactionally
```

| Layer | Responsibility |
|-------|----------------|
| Zod | Types, formats, required, min/max, refine uniqueness **against store snapshot** |
| Service | Stock math, status transitions, reservations, approvals, soft locks |
| UI | Disable invalid actions; `ConfirmDialog` for destructive/financial ops |

Suggested schema home: `src/lib/validators/*.ts`  
Shared primitives: `src/lib/validators/common.ts`

---

## 2. Shared Field Primitives

| Primitive | Zod rule (summary) | Notes |
|-----------|--------------------|-------|
| `email` | `z.string().email()` | Lowercase trim |
| `phoneIN` | `/^[6-9]\d{9}$/` or with `+91` optional | Indian mobile |
| `gstin` | `/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/` | 15-char GSTIN |
| `pinCode` | `/^\d{6}$/` | Indian PIN |
| `stateCode` | enum of Indian state codes | e.g. MH, KA, DL |
| `sku` | `^[A-Z0-9][A-Z0-9\-_./]{1,31}$` | Uppercase normalize |
| `hsn` | 4–8 digit string | HSN/SAC-style |
| `moneyINR` | `z.number().nonnegative().finite()` | Store paise or rupees consistently — **STOCKFLOW: rupees number, 2 dp** |
| `qty` | `z.number().positive().finite()` for movements; `nonnegative` for balances | |
| `percent` | `0–100` | GST rate |
| `uuid` / `cuid` | string id | FKs |
| `otp` | `/^\d{6}$/` | Demo accepts only `123456` at service layer |
| `passwordDemo` | min 8 for form UX | Compare only to `Demo@123` in auth service |

### Uniqueness helpers

```ts
// Pseudocode
skuUnique: z.string().superRefine((sku, ctx) => {
  const exists = productStore.getState().products …
  if (exists && exists.id !== editingId) ctx.addIssue({ code: 'custom', message: 'SKU already exists' })
})
```

Same pattern: serial number, barcode (optional unique), warehouse code, supplier code, customer code, document numbers (sequence-generated — usually not user-editable).

---

## 3. Zod Schemas by Entity (Overview)

### 3.1 Auth

| Schema | Key fields / rules |
|--------|--------------------|
| `loginSchema` | email required; password min 1 (demo); trim |
| `otpSchema` | 6 digits |
| `forgotPasswordSchema` | email |
| `resetPasswordSchema` | token min 1; password min 8; confirm match |
| `profileSetupSchema` | displayName 2–80; phoneIN optional; preferredWarehouseId optional |

### 3.2 Product & catalog

| Schema | Rules |
|--------|-------|
| `productSchema` | name required 2–120; sku unique; categoryId required; uomId required; unitCost ≥ 0; unitPrice ≥ 0; gstRate 0–100; hsn optional; reorderLevel ≥ 0; reorderQty ≥ 0; trackBatch/trackSerial boolean — **not both required**, both allowed; barcode optional unique; status Active/Inactive |
| `categorySchema` | name unique among active; parentId optional acyclic |
| `brandSchema` | name required |
| `uomSchema` | code unique; name required |

**Cross-field:** if `trackSerial` then default UoM should be discrete (whole numbers) — warn if qty decimals.

### 3.3 Warehouse / location

| Schema | Rules |
|--------|-------|
| `warehouseSchema` | code unique; name; address; capacityUnits ≥ 0 optional; isActive |
| `zoneSchema` | warehouseId; code unique per warehouse |
| `locationSchema` | warehouseId; zoneId; code unique per warehouse; type aisle/rack/shelf/bin |

### 3.4 Inventory

| Schema | Rules |
|--------|-------|
| `adjustmentSchema` | warehouseId, locationId, productId required; qtyDelta ≠ 0; reason enum required; notes max 500; batchId required if product.trackBatch; serialIds length = \|qty\| if trackSerial |
| `cycleCountLineSchema` | countedQty ≥ 0 |

### 3.5 Transfer

| Schema | Rules |
|--------|-------|
| `transferSchema` | sourceWarehouseId ≠ destWarehouseId; ≥1 line; each line qty > 0; product active; available at source ≥ qty (at submit/dispatch as defined below) |

### 3.6 Procurement

| Schema | Rules |
|--------|-------|
| `purchaseOrderSchema` | supplierId; expectedDate optional; lines ≥1; qty > 0; unitPrice ≥ 0; taxRate 0–100 |
| `grnSchema` | poId; lines with receivedQty > 0; receivedQty ≤ remaining open qty on PO line; locationId required; batch/serial capture when flagged |

### 3.7 Sales

| Schema | Rules |
|--------|-------|
| `salesOrderSchema` | customerId; lines ≥1; qty > 0; unitPrice ≥ 0; **available check** on confirm/reserve; credit limit check |
| `shipmentSchema` | soId; ship qty ≤ reserved/open; serials if required |

### 3.8 Parties

| Schema | Rules |
|--------|-------|
| `supplierSchema` | name; code unique; gstin format if provided; email/phone optional valid; creditTerms days ≥ 0 |
| `customerSchema` | name; code unique; gstin; phone; email; **creditLimit ≥ 0** |

### 3.9 Returns

| Schema | Rules |
|--------|-------|
| `returnSchema` | type customer\|supplier; partyId; lines qty > 0; disposition enum per line on process |

### 3.10 Batch / serial

| Schema | Rules |
|--------|-------|
| `batchSchema` | productId; batchNumber unique per product; expiryDate ≥ mfgDate if both set |
| `serialSchema` | productId; serialNumber **globally unique**; status enum |

### 3.11 Finance / settings / users

| Schema | Rules |
|--------|-------|
| `invoiceSchema` | party, lines, GST consistency (CGST+SGST or IGST) |
| `companyProfileSchema` | legalName; gstin; address; currency locked INR for demo |
| `userSchema` | email unique; roleId required; no plaintext password field in edit UI for demo users |
| `taxConfigSchema` | hsn; rates sum rules for intra vs inter state |

---

## 4. Core Stock Formula

From [08 — Data Model](./08-database-and-data-model.md):

```
available = onHand - reserved - damaged - quarantined
```

**Invariants (services must assert)**

1. `reserved + damaged + quarantined ≤ onHand`
2. `available ≥ 0` after every mutation (clamp forbidden — fail instead)
3. `onHand`, `reserved`, `damaged`, `quarantined` are never negative
4. In-transit qty is **not** in source `onHand` after dispatch and **not** in destination until receive
5. `available` is **derived** — never persisted as source of truth

---

## 5. Business Rules — Stock Mutations

### 5.1 Cannot oversell

| When | Rule |
|------|------|
| SO Confirm → Reserve | For each line, `qty ≤ available` at fulfilling warehouse/location (or sum across allowed locations per policy) |
| Ship | Ship qty ≤ reserved qty for that SO line; release reservation and decrement `onHand` atomically |
| Failure | Block with message: `Insufficient available stock for SKU {sku} (need X, available Y)` |

### 5.2 Cannot over-transfer

| When | Rule |
|------|------|
| Transfer create (soft) | Warn if qty > available |
| Transfer dispatch (hard) | `qty ≤ available` at source; then `onHand -= qty`, track `inTransitQty += qty` |
| Receive | `receivedQty ≤ inTransitQty`; destination `onHand += receivedQty`; `inTransitQty -= receivedQty` |
| Over-receive | Reject |

### 5.3 No stock duplication on transfer

| Forbidden | Why |
|-----------|-----|
| Adding to destination without removing from source | Double counts |
| Leaving qty in source `onHand` while also `inTransit` | Double counts |
| Receiving more than dispatched | Inflation |

**Correct path:** Dispatch removes source onHand → inTransit → Receive adds dest onHand and clears inTransit. Ledger: `TRANSFER_OUT` then `TRANSFER_IN`.

### 5.4 Reservation on confirm

```
SO: Draft → Confirmed → Reserved → …
On reserve (or confirm-if-policy-auto-reserves):
  reserved += qty
  (optional RESERVE ledger / StockReservation rows)
On cancel before ship:
  reserved -= qty (RELEASE_RESERVE)
```

### 5.5 Deduct on ship

```
On ship:
  reserved -= qty
  onHand  -= qty
  ledger SALES_ISSUE
  serial status → Sold (if tracked)
```

### 5.6 Increase on GRN / receive transfer

```
On GRN accept:
  onHand += receivedQty
  ledger PURCHASE_RECEIPT
  create/attach batches & serials

On transfer receive:
  onHand(dest) += qty
  inTransit -= qty
  ledger TRANSFER_IN
```

### 5.7 Adjustments

- `qtyDelta` applied to `onHand` (and optionally damaged/quarantine buckets by reason)
- Reason required; approval may be required above threshold (settings)
- Posting creates ledger `ADJUSTMENT` / `DAMAGE` / etc.

### 5.8 Returns dispositions

| Disposition | Effect |
|-------------|--------|
| `restock` | `onHand += qty` (available increases); ledger `SALES_RETURN` / purchase return inverse |
| `damage` | `onHand += qty` and `damaged += qty` **or** move into damaged bucket per standard model |
| `quarantine` | `onHand += qty` and `quarantined += qty` |
| `scrap` / write-off | Optional: no onHand increase; finance note only |

Customer return must reference original SO when provided; qty ≤ originally shipped (policy).

### 5.9 Batch expiry

- Cannot reserve/ship/sell from batch with `expiryDate < today` unless Super Admin override + confirm
- Expiry report and notifications for ≤ N days (settings default 30)
- Recall flag blocks movements

### 5.10 Serial uniqueness

- `serialNumber` unique across system
- Status machine: `Available → Reserved → Sold` (or `InTransit`, `Returned`, `Scrapped`)
- Cannot assign one serial to two open documents
- Transfer/ship must pass serial ids matching qty for serial-tracked products

---

## 6. Document Status Transitions

### 6.1 Purchase Order

```
Draft → Submitted → Approved → Ordered → Partially Received → Received → Closed
                 ↘ Rejected
Any pre-Received (policy) → Cancelled
```

| From → To | Permission | Extra rules |
|-----------|------------|-------------|
| Draft → Submitted | Edit/Create | ≥1 line |
| Submitted → Approved / Rejected | Approve | Reject requires reason |
| Approved → Ordered | Edit | Optional auto |
| Ordered/Partial → Partial/Received | via GRN service | qty math |
| * → Cancelled | Edit/Approve per policy | No cancelling if fully Received; reverse via returns |
| → Closed | Edit | All lines received or cancelled |

### 6.2 Sales Order

```
Draft → Confirmed → Reserved → Picking → Packed → Shipped → Delivered → Closed
                                                      ↘ Returns
Any pre-Shipped (policy) → Cancelled
```

| Transition | Stock effect |
|------------|--------------|
| → Reserved | +reserved |
| → Shipped | −reserved, −onHand |
| → Cancelled (pre-ship) | −reserved if any |
| Delivered / Closed | no stock change |

**Credit limit:** on Confirm, `outstanding + orderTotal ≤ creditLimit` (unless role override + confirm).

### 6.3 Stock Transfer

```
Requested → Approved → Dispatched → In Transit → Partially Received → Received
          ↘ Rejected / Cancelled
                                         ↘ Discrepancy
```

| Transition | Stock effect |
|------------|--------------|
| → Dispatched / In Transit | source onHand ↓, inTransit ↑ |
| → Received / Partial | dest onHand ↑, inTransit ↓ |
| Discrepancy | variance adjustment workflow |

---

## 7. Approval Gates by Role

| Document | Approve verb module | Typical approver roles |
|----------|---------------------|------------------------|
| PO | `procurement` | Procurement Manager, Super Admin, Operations (per matrix) |
| Transfer | `transfers` | Warehouse Manager, Operations, Super Admin |
| SO | `sales` (if approval enabled) | Sales Manager, Super Admin |
| Adjustment above threshold | `inventory` approve or settings flag | Inventory Manager, Super Admin |
| Return credit | `returns` | Sales / Finance per matrix |

Without `approve`, Approve/Reject buttons hidden; service rejects with `FORBIDDEN`.

---

## 8. Soft Locks

| Lock type | Behavior |
|-----------|----------|
| Status lock | Fields immutable when status ∉ editable set (e.g. Received PO lines) |
| Concurrent demo lock | Optional `lockedByUserId` + `lockedAt` on entity; show `SoftLockBanner`; Super Admin can force unlock |
| Sequence lock | Document numbers never reused |
| Soft delete | Masters: `deletedAt` set; blocked if open documents reference (service check) |

Editable status examples:

| Entity | Editable when |
|--------|----------------|
| Product | Always (except deleted); SKU change restricted if stock movements exist |
| PO | Draft / Rejected (limited) |
| SO | Draft |
| Transfer | Requested (pre-approve) |
| GRN | Draft only before post |

---

## 9. Confirmation Dialogs (Required)

Use `ConfirmDialog` before committing:

| Action | Confirm copy focus |
|--------|--------------------|
| Delete / soft-delete master | Irreversible for demo UX; mentions references |
| Post stock adjustment | Qty delta + warehouse + value impact |
| Post cycle count variance | Variance qty |
| Approve / Reject PO, SO, Transfer | Document number + party |
| Dispatch transfer | Source warehouse stock will decrease |
| Receive transfer / post GRN | Stock will increase at destination |
| Ship SO | Inventory deduction + irreversible ship |
| Process return disposition | Restock vs damage vs quarantine |
| Cancel document with reservations | Releases reserved qty |
| Demo data reset | Wipes local demo state |
| Override expired batch / credit limit | Explicit risk acknowledgement |
| Void payment / invoice (demo) | Financial impact |

**Rule:** Enter key should not silently confirm destructive dialogs without focus on Confirm; prefer typed confirm for **Demo Reset** (`RESET`).

---

## 10. GST / Money Rules (Indian Context)

| Rule | Detail |
|------|--------|
| Currency | INR only in demo |
| Tax on lines | `lineTaxable = qty * unitPrice`; apply GST % |
| Intra-state | Split CGST + SGST (= rate/2 each) when supplier/customer state == company state |
| Inter-state | IGST = full rate |
| Totals | Persist taxable, tax components, grand total; UI shows all |
| Rounding | Round money to 2 decimal places at line and document level consistently |

---

## 11. Service Assertion Helpers (Contract)

```ts
assertPermission(role, module, verb)
assertAvailable(productId, warehouseId, locationId, qty, batchId?)
assertTransition(entity, from, to)
assertCreditLimit(customerId, additionalAmount)
assertSerialsAvailable(serialIds)
assertBatchNotExpired(batchId, { allowOverride })
assertNotSoftLocked(entity)
```

All return `Result` / throw domain `AppError` with user-safe messages.

---

## 12. Implementation Checklist

- [ ] Common Zod primitives + per-entity schemas
- [ ] RHF resolvers on all create/edit forms
- [ ] Uniqueness refinements use live store data
- [ ] available formula single shared selector
- [ ] Oversell / over-transfer blocked in services
- [ ] Transfer path cannot duplicate stock
- [ ] PO/SO/Transfer transitions match §6
- [ ] Reserve on confirm/reserve; deduct on ship; increase on GRN/receive
- [ ] Return dispositions update buckets correctly
- [ ] Batch expiry + serial uniqueness enforced
- [ ] Approval + soft locks + confirm dialogs wired
- [ ] GST split logic for Indian intra/inter state

---

## 13. Related Documents

| Doc | Topic |
|-----|-------|
| 08 | Balance buckets & ledger types |
| 09 | Service orchestration |
| 12 | Auth validation |
| 13 | Metrics that depend on these rules |
| 15 | Seed data that must satisfy invariants |
