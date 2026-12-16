# 15 — Demo Data and Seed Strategy

| Attribute | Value |
|-----------|-------|
| **Product** | STOCKFLOW ERP |
| **Tagline** | Intelligent Inventory. Seamless Operations. |
| **Document** | 15 — Demo Data and Seed Strategy |
| **Version** | 1.0 |
| **Status** | Implementation-ready |
| **Scope** | Deterministic seed · Indian business context · referential integrity · reset |

Cross-references: [08 Data model](./08-database-and-data-model.md) · [09 Stores](./09-zustand-state-management.md) · [05 Roles](./05-user-roles-and-permissions.md) · [12 Auth](./12-authentication-and-security.md) · [14 Rules](./14-validation-and-business-rules.md)

---

## 1. Goals

| Goal | Detail |
|------|--------|
| Instant demo | App boots with rich, coherent Indian ops data |
| Deterministic | Same seed every reset — fixed RNG seed |
| Referential integrity | Every FK resolves; stock math invariants hold |
| Interconnected stories | Follow one SKU from PO → GRN → transfer → SO → return |
| Honest portfolio | Clearly sample/demo data — not live customer data |
| Resettable | One-click restore from Settings → Demo |

---

## 2. Deterministic RNG

```ts
// src/seed/rng.ts
// Mulberry32 or similar PRNG seeded with constant
export const SEED_CONSTANT = 0x57464c4f // 'WFLO' / STOCKFLOW-chosen fixed int

export function createRng(seed = SEED_CONSTANT): () => number
export function pick<T>(rng: () => number, arr: T[]): T
export function intBetween(rng: () => number, min: number, max: number): number
export function sampleN<T>(rng: () => number, arr: T[], n: number): T[]
```

**Rules**

- All random choices (names, qty, dates offsets) go through `createRng(SEED_CONSTANT)`
- Never use `Math.random()` in seed builders
- IDs: prefer **stable** IDs for core entities (`usr_admin`, `wh_mum_01`, `prd_0001`) so deep links in docs/tours work; use PRNG only for bulk filler where stability is less critical — **or** derive IDs from index (`prd_${String(i).padStart(4,'0')}`) for full stability
- **Preferred:** fully deterministic IDs from indices + fixed maps (no UUID.random in seed)

---

## 3. Target Counts (Minimums)

| Entity | Minimum | Suggested seed target |
|--------|---------|----------------------|
| Users (demo roles) | 9 | 9 |
| Roles / permission rows | 9 roles | full matrix |
| Products | 150+ | 160 |
| Categories | 15+ | 18 |
| Brands | 8+ | 12 |
| UOMs | 6+ | 8 |
| Suppliers | 20+ | 24 |
| Customers | 30+ | 36 |
| Warehouses | 5+ | 6 |
| Zones | 10+ | 18 (3 per WH) |
| Locations | 30+ | 48+ |
| Inventory balance records | 100+ | 180+ |
| Stock ledger entries | 200+ | 400+ (from docs) |
| Purchase orders | 30+ | 36 |
| PO lines | — | 100+ |
| Goods receipts (GRN) | 20+ | 24 |
| Sales orders | 40+ | 48 |
| Shipments | 20+ | 30 |
| Transfers | 20+ | 24 |
| Adjustments | 20+ | 24 |
| Batches | 30+ | 40 |
| Serial numbers | 50+ | 80 |
| Returns | 15+ | 18 |
| Notifications | 20+ | 28 |
| Audit activities | 50+ | 80+ |
| Invoices / payments | 15+ | 20 |
| Requisitions | 10+ | 12 |

Seed **must fail CI/unit smoke** if counts drop below minimums after build.

---

## 4. Indian Business Context

### 4.1 Company profile (seed)

| Field | Example |
|-------|---------|
| Legal name | STOCKFLOW Demo Private Limited |
| Trade name | STOCKFLOW |
| GSTIN | `27AABCU9603R1ZM` (valid **format**; illustrative) |
| PAN-style | embedded in GSTIN |
| Address | Andheri East, Mumbai, Maharashtra 400069 |
| State code | MH |
| Currency | INR |
| FY | Apr–Mar label in finance views |

### 4.2 Naming patterns

| Entity | Pattern examples |
|--------|------------------|
| Suppliers | Bharat Components Pvt Ltd, Deccan Packagings, Shakti Electricals, Eastern Polymers, … |
| Customers | Acme Retail India, Nova Hospitals Chain, GreenCart Grocers, Metro Hardware Co, … |
| Warehouses | Mumbai Central DC, Pune Fulfillment, Bengaluru South, Delhi NCR Hub, Hyderabad Bonded, Chennai Spares |
| Product names | Mix of industrial/retail SKUs: fasteners, packaging, electronics accessories, FMCG sample SKUs |
| Streets | SG Highway, Ring Road, MIDC, Peenya, Okhla, Ambattur — city-appropriate |
| Phones | `9XXXXXXXXX` Indian mobiles |
| Emails | `ops@supplier-slug.in`, customers `@company.co.in` |
| Money | Prices in INR; GST 0 / 5 / 12 / 18 / 28 on products |

### 4.3 Document number prefixes

| Doc | Pattern |
|-----|---------|
| PO | `PO-2026-00001` |
| SO | `SO-2026-00001` |
| TR | `TR-2026-00001` |
| GRN | `GRN-2026-00001` |
| ADJ | `ADJ-2026-00001` |
| RMA | `RMA-2026-00001` |
| INV | `INV-2026-00001` |

Sequences in `settingsStore.sequences` initialized to last used + 1.

---

## 5. Seed File Structure

```
src/seed/
  index.ts                 # buildSeed(): SeedPayload; export reset helpers
  rng.ts                   # deterministic PRNG
  constants.ts             # SEED_CONSTANT, count targets, company defaults
  ids.ts                   # stable id helpers
  users.ts                 # 9 users + roles + permissions
  catalog/
    categories.ts
    brands.ts
    uoms.ts
    products.ts            # 150+ products
  parties/
    suppliers.ts
    customers.ts
  warehouses/
    warehouses.ts
    zones.ts
    locations.ts
  inventory/
    balances.ts
    reservations.ts
    ledger.ts
    adjustments.ts
  procurement/
    requisitions.ts
    purchaseOrders.ts
    goodsReceipts.ts
    supplierInvoices.ts
  sales/
    salesOrders.ts
    shipments.ts
  transfers/
    transfers.ts
  traceability/
    batches.ts
    serials.ts
  returns/
    returns.ts
  finance/
    invoices.ts
    payments.ts
    taxConfigs.ts
  system/
    notifications.ts
    audit.ts
    settings.ts
    sequences.ts
  stories/
    walkthrough.ts         # explicit linked IDs for guided demos (optional)
  validateSeed.ts          # assert counts + FK integrity + stock invariants
```

### 5.1 `SeedPayload` shape

```ts
interface SeedPayload {
  meta: { version: number; seededAt: string; rngSeed: number }
  users: User[]
  roles: Role[]
  permissions: Permission[]
  categories: Category[]
  brands: Brand[]
  uoms: UOM[]
  products: Product[]
  suppliers: Supplier[]
  customers: Customer[]
  warehouses: Warehouse[]
  zones: Zone[]
  locations: Location[]
  balances: InventoryBalance[]
  reservations: StockReservation[]
  ledger: StockLedger[]
  adjustments: StockAdjustment[]
  requisitions: PurchaseRequisition[]
  purchaseOrders: PurchaseOrder[]
  poLines: POLine[]
  goodsReceipts: GoodsReceipt[]
  supplierInvoices: SupplierInvoice[]
  salesOrders: SalesOrder[]
  soLines: SOLine[]
  shipments: Shipment[]
  transfers: Transfer[]
  transferLines: TransferLine[]
  batches: Batch[]
  serials: SerialNumber[]
  returns: Return[]
  invoices: Invoice[]
  payments: PaymentRecord[]
  taxConfigs: TaxConfig[]
  notifications: Notification[]
  audit: AuditLog[]
  settings: Settings
  company: CompanyProfile
  sequences: Record<string, number>
}
```

### 5.2 `buildSeed()` order

Build **parents before children**:

1. settings + company + tax + sequences + roles/permissions/users  
2. uoms → categories → brands → products  
3. warehouses → zones → locations  
4. suppliers → customers  
5. batches / serial definitions (as needed)  
6. opening balances + opening ledger  
7. POs → GRNs (mutate balances via **same functions as services** or mirrored seed writers)  
8. Transfers  
9. SOs → reservations → shipments  
10. Adjustments · returns · finance docs  
11. notifications · audit  
12. `validateSeed(payload)`  

**Critical:** Prefer calling shared `seedWriters` that mirror service invariants so seed never violates `available` math.

---

## 6. Referential Integrity Rules

| Rule | Check |
|------|-------|
| User.roleId | ∈ roles |
| Product.categoryId / brandId / uomId | ∈ respective collections |
| Zone.warehouseId | ∈ warehouses |
| Location.warehouseId & zoneId | consistent pair |
| Balance.productId / warehouseId / locationId | valid; location belongs to warehouse |
| Balance.batchId | if set, batch.productId matches |
| PO.supplierId | ∈ suppliers |
| POLine.productId / poId | valid |
| GRN.poId | ∈ POs; lines ⊆ PO lines |
| SO.customerId | ∈ customers |
| Transfer warehouses | source ≠ dest; both exist |
| Reservation.soLineId | ∈ SO lines; qty ≤ rules |
| Serial.productId | product.trackSerial === true |
| Batch.productId | product.trackBatch === true |
| Return party | matches type |
| Ledger FKs | product/warehouse exist |
| Notification.href ids | optional soft check |
| Audit.actorUserId | ∈ users (or `system`) |

`validateSeed` throws with actionable path if any check fails.

### Stock invariant checks post-seed

```
for each balance:
  onHand >= 0
  reserved, damaged, quarantined >= 0
  reserved + damaged + quarantined <= onHand

for each open reservation:
  matches balance.reserved aggregation

sum(inTransit on lines) consistent with transfer statuses
```

---

## 7. Interconnection Strategy

Seed should support narrative demos:

### Story A — Fastener replenishment (Mumbai → Pune)

1. Product `prd_hex_m8` low stock at Pune  
2. Open PO to `Bharat Components` Partially Received  
3. GRN posted at Mumbai Central DC  
4. Transfer `TR-2026-…` In Transit or Received to Pune  
5. SO to `Metro Hardware` Reserved/Shipped using that SKU  
6. Notification: low stock + transfer updates  
7. Audit trail spans PO approve → GRN → transfer → ship  

### Story B — Serial electronics

1. Serial-tracked SKU with 50+ serial numbers  
2. GRN creates serials `Available`  
3. SO reserves specific serials → ships → `Sold`  
4. One customer return → disposition restock → serial `Available` again  

### Story C — Batch expiry risk

1. Batches with expiry in 7 / 20 / 45 / past days  
2. Dashboard KPI + batch expiry report populated  
3. One recalled batch blocked from sales  

### Story D — Multi-status pipeline

Ensure **distribution** across statuses (not all Draft):

| Doc | Mix (illustrative) |
|-----|--------------------|
| PO | Draft, Submitted, Approved, Ordered, Partial, Received, Closed, Rejected, Cancelled |
| SO | Draft, Confirmed, Reserved, Packed, Shipped, Delivered, Closed, Cancelled |
| Transfer | Requested, Approved, In Transit, Received, Discrepancy, Cancelled |

### Warehouse coverage

Every warehouse has: zones, locations, balances, at least one inbound and one outbound document in history.

---

## 8. Users Seed (9 Roles)

Align with doc 05 / 12:

| Stable ID | Email | Role |
|-----------|-------|------|
| `usr_admin` | admin@stockflow.demo | Super Admin |
| `usr_warehouse` | warehouse@stockflow.demo | Warehouse Manager |
| `usr_inventory` | inventory@stockflow.demo | Inventory Manager |
| `usr_procurement` | procurement@stockflow.demo | Procurement Manager |
| `usr_sales` | sales@stockflow.demo | Sales Manager |
| `usr_finance` | finance@stockflow.demo | Finance Manager |
| `usr_operations` | operations@stockflow.demo | Operations Manager |
| `usr_auditor` | auditor@stockflow.demo | Auditor |
| `usr_staff` | staff@stockflow.demo | Warehouse Staff |

- Display names: Indian given + family names  
- `mfaEnabled: true` for all  
- **No plaintext passwords in persisted store payload** — login compares against `demoAuth` config  
- Avatars: initials only  

---

## 9. Reset Function

### 9.1 API

```ts
// lib/services/demoService.ts
resetDemoData(options?: { preserveTheme?: boolean }): void
```

### 9.2 Behavior

1. Require `manage_settings` (Super Admin)  
2. `ConfirmDialog` with typed `RESET`  
3. `payload = buildSeed()`  
4. For each domain store: `replaceAll(slice)`  
5. `authStore`: optionally keep current session **or** force re-login — **recommended:** preserve current user session + re-bind userId if still exists  
6. `preserveTheme: true` keeps appearance settings from previous `settingsStore`  
7. Clear export history / UI ephemeral state  
8. Toast: “Demo data restored.”  
9. Audit: `DEMO_RESET`  
10. Navigate to `/app`  

### 9.3 First load

```
If no persist / version mismatch:
  run buildSeed() → hydrate all stores
Else:
  rehydrate persist; migrate if seed meta.version behind
```

### 9.4 Seed versioning

```ts
meta.version = 1  // bump when shape changes; migrate or full reset
```

On incompatible version: auto reset with banner “Demo data upgraded — state reset.”

---

## 10. Persistence Interaction

| Store | Seed replaces |
|-------|---------------|
| All domain stores | Yes on reset |
| `authStore` session | Preserve identity; never seed passwords |
| `uiStore` | Reset ephemeral; optional keep sidebarCollapsed |
| localStorage keys | `stockflow:*` written via zustand persist after replaceAll |

**Do not** commit large generated JSON to git if avoidable — generate in `buildSeed()` from compact arrays + PRNG so the repo stays maintainable. Small fixed fixtures (company, users, walkthrough IDs) are fine as literals.

---

## 11. Landing Quality Bar (Seed-Adjacent Content)

Seed supports the CareSuite-style portfolio landing (see docs 10 & 11):

| Requirement | Seed / content implication |
|-------------|---------------------------|
| Dual CTAs | Demo selector lists 9 seeded personas |
| Honest MFA | Users all `mfaEnabled`; OTP always `123456` |
| Feature → real pages | Counts above ensure modules are non-empty |
| No fake verified testimonials | Marketing copy only; not seeded as “verified reviews” entities |
| Illustrative label | Report/dashboard footer: “Demo dataset” |

---

## 12. Implementation Checklist

- [ ] `createRng(SEED_CONSTANT)` used everywhere in seed  
- [ ] Counts meet §3 minimums; `validateSeed` enforces  
- [ ] Indian names, addresses, phones, GSTIN format, INR, GST rates  
- [ ] Stable IDs for users, warehouses, walkthrough products  
- [ ] Status mix across PO/SO/Transfer  
- [ ] Stories A–D linkable in UI  
- [ ] Stock invariants pass  
- [ ] `demoService.resetDemoData` + typed confirm  
- [ ] No passwords in `SeedPayload` / persist  
- [ ] File layout under `src/seed/` as §5  

---

## 13. Related Documents

| Doc | Topic |
|-----|-------|
| 01 | Frontend-only / seed reset goals |
| 08 | Entity shapes & stock formulas |
| 09 | `replaceAll` + persist |
| 12 | Demo credentials |
| 13 | Reports need volume & status mix |
| 14 | Invariants seed must satisfy |
