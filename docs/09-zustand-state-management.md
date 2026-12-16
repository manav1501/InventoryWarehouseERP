# 09 — Zustand State Management

**Product:** STOCKFLOW ERP  
**Stack:** React · TypeScript · Vite · Zustand · `zustand/middleware` `persist` · optional `immer`

This document defines stores/slices, state shapes, actions, selectors, persistence rules, cross-store orchestration, hydration, and demo reset. **UI components must not mutate unrelated stores directly** for multi-entity business operations.

---

## 1. Architecture Principles

| Rule | Detail |
|------|--------|
| Single responsibility | One domain store per bounded context |
| UI → Services → Stores | Pages/hooks call `lib/services/*`; services call store APIs |
| Transactional orchestration | Multi-store updates happen inside one service function (try/catch + compensating rollback where needed) |
| Derived state | Prefer selectors over duplicating `available`, totals, badge counts |
| Persist selectively | Never persist passwords, MFA secrets in cleartext, ephemeral UI, toasts |
| IDs | All entities use cuid/uuid from `lib/id` |
| Immutability | Use Immer middleware or careful spreads; ledger append-only |

### Layering

```
UI (pages/components)
  → lib/services/*DomainService*   (business rules, RBAC checks, orchestration)
    → *Store.getState().actions     (pure-ish state patches)
      → persist storage (localStorage)
```

**Allowed:** UI may read many stores via selectors; UI may call trivial local UI stores (sidebar open, table column visibility) directly.  
**Forbidden:** UI calling `inventoryStore.setState` to bump stock while also editing a PO in the same click handler.

---

## 2. Persist Configuration (Global)

**Storage key prefix:** `stockflow:`  
**Storage engine:** `localStorage` (optionally `sessionStorage` for `auth` token-only in stricter demos)

### Persist allowlist philosophy

| Persist | Do not persist |
|---------|----------------|
| Master data & documents | Plaintext passwords, `passwordHash` in exports |
| Inventory balances & ledger | One-time MFA challenge codes |
| Settings, company, tax | Ephemeral `mfaPending` challenge nonce (optional) |
| Notifications (capped) | Toast queue, modal open state |
| Audit logs (capped, e.g. last 5k) | Command palette open, transient form dirty flags |
| Auth session token, userId, expiresAt, mfaVerified | Full `mfaSecret` if possible — prefer flag-only |

### Example persist wrapper pattern

```ts
// Pseudocode — implementation reference only
persist(
  (set, get) => ({ /* state + actions */ }),
  {
    name: 'stockflow:inventory',
    partialize: (s) => ({
      balances: s.balances,
      adjustments: s.adjustments,
      ledger: s.ledger,
      // omit: isLoading, error, selectedIds
    }),
    version: 1,
    migrate: (persisted, version) => { /* … */ },
  }
)
```

### Hydration

- Use `onRehydrateStorage` to set `hasHydrated` flags.
- App shell shows skeleton until **auth + critical domain stores** hydrated.
- `useStore.persist.hasHydrated()` or custom `uiStore.hydration` gate routes.

---

## 3. Cross-Store Orchestration & Domain Services

| Service | Path (suggested) | Orchestrates |
|---------|------------------|--------------|
| `authService` | `lib/services/authService.ts` | authStore, userStore, auditStore |
| `productService` | `lib/services/productService.ts` | productStore, auditStore |
| `inventoryService` | `lib/services/inventoryService.ts` | inventoryStore, batchStore, serialStore, auditStore |
| `transferService` | `lib/services/transferService.ts` | transferStore, inventoryStore, serialStore, notificationStore, auditStore |
| `procurementService` | `lib/services/procurementService.ts` | procurementStore, inventoryStore, supplierStore, batch/serial, financeStore, auditStore |
| `salesService` | `lib/services/salesService.ts` | salesStore, inventoryStore, customerStore, financeStore, serial/batch, auditStore |
| `returnsService` | `lib/services/returnsService.ts` | returnsStore, inventoryStore, sales/procurement, finance, audit |
| `financeService` | `lib/services/financeService.ts` | financeStore, sales/procurement refs, audit |
| `demoService` | `lib/services/demoService.ts` | **all** domain stores reset + seed |
| `searchService` | `lib/services/searchService.ts` | read-only across stores |
| `reportService` | `lib/services/reportService.ts` | read + export helpers |

### Centralized transactional actions (must be services)

1. **Receive PO / post GRN** — balances + ledger + PO line qty + batches/serials + notifications  
2. **Ship SO** — consume reservations + onHand − + ledger + serial status + shipment + optional invoice  
3. **Complete / receive transfer** — source/dest/in-transit consistency + ledger  
4. **Post stock adjustment / cycle count** — balances + ledger + adjustment status  
5. **Process return dispositions** — bucket moves + ledger + finance credit stubs  

### Rollback strategy (client)

Because there is no real DB transaction:
1. Capture snapshots of affected slices before mutation **or**
2. Apply updates in memory object then `set` once per store in a fixed order **or**
3. On failure after partial writes, restore snapshots and toast error.

Preferred: build next-state patches, validate invariants, then commit all `set`s.

---

## 4. Store Catalog

### 4.1 `authStore`

**File:** `src/stores/authStore.ts`

**State**
```ts
{
  session: Session | null
  userId: string | null
  mfaPending: boolean
  status: 'anonymous' | 'authenticated' | 'mfa' | 'expired'
  lastError: string | null
  hasHydrated: boolean
}
```

**Actions**
- `setSession(session)`
- `clearSession()`
- `setMfaPending(boolean)`
- `markExpired()`
- `setError(message | null)`

**Selectors**
- `selectIsAuthenticated`
- `selectMfaRequired`
- `selectSessionExpiresAt`

**Persist:** `session` (without secrets), `userId`, `status` (map expired→anonymous on boot if past `expiresAt`).  
**Do not persist:** password, OTP input, `lastError` (optional).

**Example signatures**
```ts
login(email: string, password: string): Promise<Result>
demoLogin(personaKey: string): Promise<Result>
verifyMfa(code: string): Promise<Result>
logout(): void
```
*(Implemented on `authService`, which writes `authStore`.)*

---

### 4.2 `userStore`

**State**
```ts
{
  users: Record<string, User>
  roles: Record<string, Role>
  permissions: Record<string, Permission>
}
```

**Actions**
- `upsertUser`, `softDeleteUser`
- `setRoles`, `setPermissions`
- `replaceAll(seed)`

**Selectors**
- `selectUserById(id)`
- `selectCurrentUser` (joins auth.userId)
- `selectPermissionsForRole(roleId)`
- `selectHasPermission(key)` 

**Persist:** users (strip or redact `passwordHash` in `partialize` — keep hash only if demo login requires offline auth; never expose via public selector), roles, permissions.

---

### 4.3 `productStore`

**State**
```ts
{
  products: Record<string, Product>
  categories: Record<string, Category>
  brands: Record<string, Brand>
  uoms: Record<string, UOM>
  variants: Record<string, Variant>
}
```

**Actions**
- `upsertProduct`, `softDeleteProduct`
- `upsertVariant`, `upsertCategory`, `upsertBrand`, `upsertUom`
- `replaceAll(seed)`

**Selectors**
- `selectProductBySku`, `selectProductByBarcode`
- `selectVariantsByProductId`
- `selectActiveProducts`

**Persist:** all collections. Omit UI-only filters.

---

### 4.4 `inventoryStore`

**State**
```ts
{
  balances: Record<string, InventoryBalance>
  reservations: Record<string, StockReservation>
  ledger: StockLedger[]          // or Record + ordered ids
  adjustments: Record<string, StockAdjustment>
  cycleCounts: Record<string, CycleCountSession>  // optional
}
```

**Actions**
- `setBalance`, `patchBalance(id, partial)`
- `addLedgerEntry(entry)`  // append-only
- `upsertReservation`, `setReservationStatus`
- `upsertAdjustment`, `postAdjustment` // prefer service
- `replaceAll(seed)`

**Selectors**
```ts
selectBalance(productId, warehouseId, locationId, batchId?)
selectAvailable(...)           // derived formula
selectLedgerByProduct(productId)
selectLowStock(threshold?)
selectValuationInput(warehouseId?)
```

**Persist:** balances, reservations, ledger (cap growth in demo reset), adjustments.  
**Do not persist:** in-flight calculation caches.

---

### 4.5 `warehouseStore`

**State**
```ts
{
  warehouses: Record<string, Warehouse>
  zones: Record<string, Zone>
}
```

**Actions:** `upsertWarehouse`, `upsertZone`, `softDeleteWarehouse`, `replaceAll`  
**Selectors:** `selectWarehouseByCode`, `selectZonesByWarehouse`  
**Persist:** yes

---

### 4.6 `locationStore`

**State**
```ts
{
  locations: Record<string, Location>
}
```

**Actions:** `upsertLocation`, `softDeleteLocation`, `replaceAll`  
**Selectors:** `selectLocationsByWarehouse`, `selectLocationByCode`  
**Persist:** yes

---

### 4.7 `supplierStore`

**State:** `{ suppliers: Record<string, Supplier> }`  
**Actions:** CRUD soft-delete, `replaceAll`  
**Selectors:** by gstin, code, name search  
**Persist:** yes

---

### 4.8 `procurementStore`

**State**
```ts
{
  requisitions: Record<string, PurchaseRequisition>
  purchaseOrders: Record<string, PurchaseOrder>
  poLines: Record<string, POLine>           // or embedded on PO
  goodsReceipts: Record<string, GoodsReceipt>
  supplierInvoices: Record<string, SupplierInvoice>
}
```

**Actions:** upsert each doc type; status transitions via **service**  
**Selectors:** `selectOpenPoLines`, `selectPosBySupplier`, `selectGrnsByPo`  
**Persist:** yes

---

### 4.9 `salesStore`

**State**
```ts
{
  salesOrders: Record<string, SalesOrder>
  soLines: Record<string, SOLine>
  shipments: Record<string, Shipment>
}
```

**Actions:** upsert + status fields; shipping via **salesService**  
**Selectors:** `selectOrdersByCustomer`, `selectShippableOrders`  
**Persist:** yes

---

### 4.10 `customerStore`

**State:** `{ customers: Record<string, Customer> }`  
**Actions / selectors / persist:** analogous to supplierStore

---

### 4.11 `transferStore`

**State**
```ts
{
  transfers: Record<string, Transfer>
  transferLines: Record<string, TransferLine>
}
```

**Actions:** upsert docs; `dispatch`/`receive` **only** through `transferService`  
**Selectors:** `selectInTransitTransfers`, `selectTransferWithLines(id)`  
**Persist:** yes

---

### 4.12 `batchStore`

**State:** `{ batches: Record<string, Batch> }`  
**Actions:** `upsertBatch`, `markRecalled`, `replaceAll`  
**Selectors:** `selectBatchesByProduct`, `selectExpiringSoon(days)`  
**Persist:** yes

---

### 4.13 `serialStore`

**State:** `{ serials: Record<string, SerialNumber> }`  
**Actions:** `upsertSerial`, `setStatus`, `appendHistory`, `replaceAll`  
**Selectors:** `selectSerialByNumber`, `selectAvailableSerials(productId)`  
**Persist:** yes

---

### 4.14 `returnsStore`

**State:** `{ returns: Record<string, Return> }`  
**Actions:** upsert; processing via `returnsService`  
**Selectors:** by type, status, party  
**Persist:** yes

---

### 4.15 `financeStore`

**State**
```ts
{
  invoices: Record<string, Invoice>
  payments: Record<string, PaymentRecord>
  taxConfigs: Record<string, TaxConfig>
}
```

**Actions:** upsert invoice/payment; void payment  
**Selectors:** `selectAgingBuckets`, `selectInvoicesByCustomer`, `selectTaxConfigForHsn`  
**Persist:** yes

---

### 4.16 `notificationStore`

**State**
```ts
{
  notifications: Notification[]  // newest first, capped e.g. 200
}
```

**Actions:** `push`, `markRead`, `markAllRead`, `clear`, `replaceAll`  
**Selectors:** `selectUnreadCount`, `selectUnread`  
**Persist:** yes (cap). Ephemeral toast ≠ notification.

---

### 4.17 `auditStore`

**State**
```ts
{
  entries: AuditLog[]  // capped e.g. 5000
}
```

**Actions:** `append(entry)` only; `replaceAll` on seed  
**Selectors:** filter by actor, entity, date range  
**Persist:** yes (cap). Never delete individual rows in UI.

---

### 4.18 `settingsStore`

**State**
```ts
{
  settings: Settings
  company: CompanyProfile
  sequences: Record<string, number>  // PO/SO/… counters
  recentIds: string[]                // global search recents
}
```

**Actions:** `patchSettings`, `setCompany`, `nextNumber(prefix)`, `pushRecent`, `replaceAll`  
**Selectors:** `selectDefaultWarehouse`, `selectTheme`, `selectValuationMethod`  
**Persist:** yes — including theme/density.  
**Do not persist:** nothing sensitive here if MFA secrets kept out.

---

## 5. Optional `uiStore` (non-domain)

Not in the required list but recommended:

```ts
{
  sidebarCollapsed: boolean
  commandPaletteOpen: boolean
  densityOverride?: …
  hasHydratedGlobal: boolean
}
```

Persist: `sidebarCollapsed` only (optional).

---

## 6. Example Action Signatures (Services)

```ts
// inventoryService
adjustStock(input: {
  warehouseId: string
  locationId: string
  productId: string
  variantId?: string
  batchId?: string
  serialId?: string
  qtyDelta: number
  reason: AdjustmentReason
  notes?: string
}): Result<{ adjustmentId: string }>

computeValuation(input: {
  method: 'fifo' | 'weighted_average'
  asOf: string
  warehouseId?: string
}): ValuationRow[]

// transferService
createTransfer(input: CreateTransferInput): Result<{ transferId: string }>
dispatchTransfer(transferId: string): Result<void>
receiveTransfer(transferId: string, receipts: ReceiveLineInput[]): Result<void>

// procurementService
createPurchaseOrder(input: CreatePOInput): Result<{ poId: string }>
approvePurchaseOrder(poId: string): Result<void>
postGoodsReceipt(input: CreateGRNInput): Result<{ grnId: string }>

// salesService
createSalesOrder(input: CreateSOInput): Result<{ soId: string }>
reserveOrder(soId: string): Result<void>
shipOrder(soId: string, input: ShipInput): Result<{ shipmentId: string }>
markDelivered(shipmentId: string): Result<void>

// returnsService
processCustomerReturn(returnId: string, dispositions: DispositionInput[]): Result<void>

// demoService
resetAll(options?: { preserveAppearance?: boolean }): Promise<void>
```

Each service:
1. Checks `userStore` permission via current session.
2. Validates invariants (see data model).
3. Writes audit + optional notification.
4. Returns `Result` (`{ ok: true, data } | { ok: false, error }`).

---

## 7. Demo Reset Strategy

`demoService.resetAll()`:

1. Set `uiStore` blocking overlay “Resetting demo data…”.
2. Optionally snapshot `settings.theme` / `density`.
3. For each domain store: `store.persist.clear()` **or** `replaceAll(empty)` then `replaceAll(seed)`.
4. Re-seed from `src/demo/seed/*.ts` (deterministic IDs encouraged for deep-link demos).
5. Reset `sequences` to seed baselines.
6. Re-apply appearance prefs if preserved.
7. `authService.demoLogin(lastPersona | admin)` or force `/login`.
8. `auditStore.append({ action: 'DEMO_RESET', … })` after seed.
9. Clear overlay; toast success.

**Order of seed (dependencies):** permissions → roles → users → company/tax/settings → warehouses/zones/locations → products/variants/categories → suppliers/customers → batches/serials → opening balances/ledger → PR/PO/GRN → SO/shipments → transfers → returns → finance → notifications → audit sample.

---

## 8. Hydration Gate

```ts
const ready =
  authStore.hasHydrated &&
  productStore.hasHydrated &&
  inventoryStore.hasHydrated &&
  settingsStore.hasHydrated
// …include others as needed
```

Until `ready`, render app shell skeletons; do not run services that assume seed presence.

---

## 9. Testing Guidance (Frontend)

- Unit-test services with fresh in-memory store states (reset between tests).
- Assert ledger length and balance invariants after GRN / ship / transfer.
- Assert UI cannot import store setters for inventory from sales pages (lint boundary optional).

---

## 10. Acceptance Checklist

- [ ] All listed stores exist with clear state boundaries.
- [ ] Persist `partialize` excludes passwords and ephemeral UI.
- [ ] GRN, SO ship, transfer, adjustment go through services only.
- [ ] `available` is selector-derived, not blindly trusted from forms.
- [ ] Demo reset reseeds deterministically.
- [ ] Hydration gate prevents flash-of-empty-state races.
- [ ] Cross-store operations audit-logged.

---

## Related Documents

- [06 — Information Architecture](./06-information-architecture.md)
- [07 — User Flows and Workflows](./07-user-flows-and-workflows.md)
- [08 — Database and Data Model](./08-database-and-data-model.md)
- [10 — UI/UX Design System](./10-ui-ux-design-system.md)
