# 13 — Reporting and Analytics

| Attribute | Value |
|-----------|-------|
| **Product** | STOCKFLOW ERP |
| **Tagline** | Intelligent Inventory. Seamless Operations. |
| **Document** | 13 — Reporting and Analytics |
| **Version** | 1.0 |
| **Status** | Implementation-ready |
| **Scope** | Reports center · dashboard KPIs · client-side export · Zustand-derived metrics |

Cross-references: [04 Modules](./04-modules-and-feature-breakdown.md) · [08 Data model](./08-database-and-data-model.md) · [09 Stores](./09-zustand-state-management.md) · [05 RBAC](./05-user-roles-and-permissions.md)

---

## 1. Architecture

```
UI Report Runner (/app/reports/:reportKey)
  → reportService.build(reportKey, filters)
      → read selectors across Zustand stores
      → return { rows, summary, chartSeries }
  → ExportMenu → exportService (CSV / XLSX / PDF / print)
```

| Rule | Detail |
|------|--------|
| Read-only | Reports never mutate stock; exports may append `EXPORT_*` audit |
| INR | All money via `en-IN` / ₹ |
| Permissions | Module `reports` + verb `view` to open; `export` to download |
| Performance | Derive from in-memory state; paginate tables; cap chart points |
| Honesty | Charts from demo seed — label “Based on demo data” in footer |

**Routes:** `/app/reports` (catalog) · `/app/reports/:reportKey` (runner) · `/app/reports/exports` (client export history)

---

## 2. Common Filter Set

| Filter | Type | Applies to |
|--------|------|------------|
| `dateFrom` / `dateTo` | ISO date | Movement, order, audit, fulfillment reports |
| `warehouseId` | id \| `all` | Inventory, warehouse, transfer, valuation |
| `categoryId` | id \| `all` | Product-scoped |
| `supplierId` | id \| `all` | Purchase, supplier |
| `customerId` | id \| `all` | Sales, customer |
| `status` | enum \| `all` | Document reports |
| `valuationMethod` | `fifo` \| `weighted_average` | Valuation |
| `expiryWithinDays` | number | Batch expiry |
| `includeInactive` | boolean | Masters |

Shared UI: `ReportFilters` + sticky `Run report` · URL sync query params (doc 06).

---

## 3. Export Capabilities

| Format | Library | Notes |
|--------|---------|-------|
| CSV | custom / Blob | UTF-8 BOM for Excel INR friendliness |
| XLSX | `xlsx` (SheetJS) | One sheet + optional Summary sheet |
| PDF | `jsPDF` (+ autoTable if used) | Title, filters, table, footer disclaimer |
| Print | `window.print` | `@media print` layout on runner |

Every export respects `PermissionGate` (`reports`, `export`) and writes optional audit: `REPORT_EXPORT` with `reportKey`, rowCount, format.

---

## 4. Report Catalog

Permission column: minimum role guidance — full matrix in doc 05 (`reports:view` / `reports:export`). Finance-heavy reports additionally expect `finance:view` for some roles.

### 4.1 Inventory Summary

| Field | Value |
|-------|-------|
| **Key** | `inventory-summary` |
| **Purpose** | Snapshot of SKU counts, on-hand qty, available qty, low/out counts by warehouse |
| **Data sources** | `inventoryStore.balances`, `productStore.products`, `warehouseStore` |
| **Filters** | warehouse, category, includeInactive |
| **Columns** | SKU, Name, Category, Warehouse, On Hand, Reserved, Damaged, Quarantined, Available, Reorder Level, Status |
| **Charts** | Stacked bar: on-hand by warehouse; donut: in-stock / low / out |
| **Export** | CSV, XLSX, PDF, Print |
| **Permissions** | `reports:view`; export `reports:export` |

**Formulas**

```
available = onHand - reserved - damaged - quarantined
lowStock  = available <= product.reorderLevel && available > 0
outOfStock = available <= 0
```

---

### 4.2 Inventory Valuation

| Field | Value |
|-------|-------|
| **Key** | `inventory-valuation` |
| **Purpose** | INR stock value by SKU / warehouse using FIFO or weighted average simulation |
| **Data sources** | `inventoryStore` (balances + ledger costs), `productStore`, `settingsStore.valuationMethod` |
| **Filters** | warehouse, category, valuationMethod, asOf date |
| **Columns** | SKU, Name, Warehouse, Qty On Hand, Unit Cost, Extended Value (INR), Method |
| **Charts** | Horizontal bar top 10 value; treemap/pie by category value |
| **Export** | CSV, XLSX, PDF, Print |
| **Permissions** | `reports:view` + typically `finance:view` for full cost columns |

```
extendedValue = qtyOnHand * unitCost(method)
totalValue    = Σ extendedValue
```

---

### 4.3 Stock Movement

| Field | Value |
|-------|-------|
| **Key** | `stock-movement` |
| **Purpose** | Ledger movements over a date range |
| **Data sources** | `inventoryStore.ledger`, `productStore`, `warehouseStore` |
| **Filters** | dateFrom/to, warehouse, product, movementType |
| **Columns** | Date, Type, SKU, Warehouse, Location, Qty, Unit Cost, Reference Type, Reference No, User |
| **Charts** | Line: daily net qty; stacked bar: movement types |
| **Export** | CSV, XLSX, PDF, Print |
| **Permissions** | `reports:view` |

---

### 4.4 Low Stock

| Field | Value |
|-------|-------|
| **Key** | `low-stock` |
| **Purpose** | Items at or below reorder level (still available > 0) |
| **Data sources** | `inventoryStore`, `productStore` |
| **Filters** | warehouse, category |
| **Columns** | SKU, Name, Warehouse, Available, Reorder Level, Reorder Qty, Suggested PO Qty, Supplier (default if any) |
| **Charts** | Bar: shortage (reorderLevel - available) |
| **Export** | CSV, XLSX, PDF, Print |
| **Permissions** | `reports:view` |

```
shortage = max(0, reorderLevel - available)
suggestedQty = max(product.reorderQty, shortage)
```

---

### 4.5 Out of Stock

| Field | Value |
|-------|-------|
| **Key** | `out-of-stock` |
| **Purpose** | Available ≤ 0 with demand or active SKU flag |
| **Data sources** | `inventoryStore`, `productStore`, optional open `salesStore` lines |
| **Filters** | warehouse, category, onlyWithOpenDemand |
| **Columns** | SKU, Name, Warehouse, Available, Open SO Qty, Last Movement Date |
| **Charts** | Count by category |
| **Export** | CSV, XLSX, PDF, Print |
| **Permissions** | `reports:view` |

---

### 4.6 Inventory Aging

| Field | Value |
|-------|-------|
| **Key** | `inventory-aging` |
| **Purpose** | Age buckets of on-hand stock by last receipt / movement date |
| **Data sources** | `inventoryStore.balances` + ledger last inbound, `productStore` |
| **Filters** | warehouse, category, asOf |
| **Columns** | SKU, Warehouse, Qty, Last Inbound, Age Days, Bucket (0–30 / 31–60 / 61–90 / 90+), Value INR |
| **Charts** | Stacked bar by bucket; value by bucket |
| **Export** | CSV, XLSX, PDF, Print |
| **Permissions** | `reports:view` |

```
ageDays = differenceInCalendarDays(asOf, lastInboundDate)
bucket  = ageDays <= 30 ? '0-30' : ageDays <= 60 ? '31-60' : …
```

---

### 4.7 Warehouse Performance

| Field | Value |
|-------|-------|
| **Key** | `warehouse-performance` |
| **Purpose** | Throughput: receipts, shipments, transfers, adjustments per warehouse |
| **Data sources** | `procurementStore` GRNs, `salesStore` shipments, `transferStore`, `inventoryStore.adjustments` |
| **Filters** | dateFrom/to, warehouse |
| **Columns** | Warehouse, GRN Count, GRN Qty, Ship Count, Ship Qty, Transfer Out/In, Adjustments, Discrepancy Count |
| **Charts** | Grouped bar per warehouse; line trend daily throughput |
| **Export** | CSV, XLSX, PDF, Print |
| **Permissions** | `reports:view` |

---

### 4.8 Warehouse Utilization

| Field | Value |
|-------|-------|
| **Key** | `warehouse-utilization` |
| **Purpose** | Capacity vs occupied (demo capacity fields on warehouse/zone) |
| **Data sources** | `warehouseStore`, `locationStore`, `inventoryStore` |
| **Filters** | warehouse |
| **Columns** | Warehouse, Zone, Locations, Occupied Locations, Capacity Units, On Hand Units, Utilization % |
| **Charts** | Gauge/bar utilization %; heatmap optional by zone |
| **Export** | CSV, XLSX, PDF, Print |
| **Permissions** | `reports:view` |

```
utilizationPct = capacityUnits > 0 ? (onHandUnits / capacityUnits) * 100 : null
```

---

### 4.9 Purchase Report

| Field | Value |
|-------|-------|
| **Key** | `purchase` |
| **Purpose** | PO volume, value (INR + GST breakdown), status mix |
| **Data sources** | `procurementStore`, `supplierStore` |
| **Filters** | dateFrom/to, supplier, status, warehouse (ship-to) |
| **Columns** | PO No, Date, Supplier, Status, Line Count, Taxable, CGST, SGST, IGST, Total INR |
| **Charts** | Monthly PO value; status donut |
| **Export** | CSV, XLSX, PDF, Print |
| **Permissions** | `reports:view` |

---

### 4.10 Supplier Performance

| Field | Value |
|-------|-------|
| **Key** | `supplier-performance` |
| **Purpose** | On-time receipt, fill rate, return rate |
| **Data sources** | `supplierStore`, `procurementStore` (PO + GRN), `returnsStore` (supplier returns) |
| **Filters** | dateFrom/to, supplier |
| **Columns** | Supplier, GSTIN, PO Count, Ordered Qty, Received Qty, Fill Rate %, On-Time %, Return Qty, Avg Lead Days |
| **Charts** | Scatter lead time vs fill rate; bar fill rate |
| **Export** | CSV, XLSX, PDF, Print |
| **Permissions** | `reports:view` |

```
fillRatePct = orderedQty > 0 ? (receivedQty / orderedQty) * 100 : 0
onTimePct   = receiptsOnOrBeforeExpected / receiptsTotal * 100
```

---

### 4.11 Sales Report

| Field | Value |
|-------|-------|
| **Key** | `sales` |
| **Purpose** | SO bookings and shipped value |
| **Data sources** | `salesStore`, `customerStore`, `financeStore` invoices optional |
| **Filters** | dateFrom/to, customer, status, warehouse |
| **Columns** | SO No, Date, Customer, Status, Taxable, GST, Total INR, Shipped Qty, Fulfilled % |
| **Charts** | Monthly sales; top customers |
| **Export** | CSV, XLSX, PDF, Print |
| **Permissions** | `reports:view` |

---

### 4.12 Customer Report

| Field | Value |
|-------|-------|
| **Key** | `customer` |
| **Purpose** | Customer activity, credit usage, outstanding |
| **Data sources** | `customerStore`, `salesStore`, `financeStore` |
| **Filters** | dateFrom/to, customer, state |
| **Columns** | Customer, GSTIN, State, Orders, Sales INR, Outstanding INR, Credit Limit, Credit Used % |
| **Charts** | Top 10 sales; outstanding bar |
| **Export** | CSV, XLSX, PDF, Print |
| **Permissions** | `reports:view` |

```
creditUsedPct = creditLimit > 0 ? (outstanding / creditLimit) * 100 : 0
```

---

### 4.13 Stock Adjustment Report

| Field | Value |
|-------|-------|
| **Key** | `stock-adjustment` |
| **Purpose** | Posted adjustments and reasons |
| **Data sources** | `inventoryStore.adjustments`, `productStore`, `userStore` |
| **Filters** | dateFrom/to, warehouse, reason, status |
| **Columns** | Adj No, Date, Warehouse, SKU, Qty Delta, Reason, Value Impact INR, Posted By, Status |
| **Charts** | Qty by reason; count by day |
| **Export** | CSV, XLSX, PDF, Print |
| **Permissions** | `reports:view` |

---

### 4.14 Transfer Report

| Field | Value |
|-------|-------|
| **Key** | `transfer` |
| **Purpose** | Inter-warehouse transfers and in-transit exposure |
| **Data sources** | `transferStore`, `warehouseStore`, `productStore` |
| **Filters** | dateFrom/to, sourceWarehouse, destWarehouse, status |
| **Columns** | Transfer No, Date, From, To, Status, Lines, Qty Dispatched, Qty Received, In Transit Qty, Discrepancy |
| **Charts** | Status mix; in-transit value estimate |
| **Export** | CSV, XLSX, PDF, Print |
| **Permissions** | `reports:view` |

---

### 4.15 Batch Expiry Report

| Field | Value |
|-------|-------|
| **Key** | `batch-expiry` |
| **Purpose** | Batches expiring within N days or already expired |
| **Data sources** | `batchStore`, `inventoryStore`, `productStore` |
| **Filters** | expiryWithinDays, warehouse, includeExpired |
| **Columns** | Batch No, SKU, Warehouse, Qty, Mfg Date, Expiry Date, Days to Expiry, Status |
| **Charts** | Histogram days-to-expiry; qty at risk |
| **Export** | CSV, XLSX, PDF, Print |
| **Permissions** | `reports:view` |

```
daysToExpiry = differenceInCalendarDays(expiryDate, today)
atRisk = daysToExpiry <= expiryWithinDays
```

---

### 4.16 Serial Report

| Field | Value |
|-------|-------|
| **Key** | `serial` |
| **Purpose** | Serial inventory by status and location |
| **Data sources** | `serialStore`, `productStore`, `warehouseStore` |
| **Filters** | status, product, warehouse |
| **Columns** | Serial No, SKU, Status, Warehouse, Location, SO/PO Ref, Updated At |
| **Charts** | Donut by status |
| **Export** | CSV, XLSX, PDF, Print |
| **Permissions** | `reports:view` |

---

### 4.17 Returns Report

| Field | Value |
|-------|-------|
| **Key** | `returns` |
| **Purpose** | Customer/supplier returns and dispositions |
| **Data sources** | `returnsStore`, `salesStore`, `procurementStore`, `inventoryStore` |
| **Filters** | dateFrom/to, type, disposition, status |
| **Columns** | RMA No, Type, Party, Date, SKU, Qty, Disposition (Restock/Damage/Quarantine), Value INR, Status |
| **Charts** | Disposition mix; returns trend |
| **Export** | CSV, XLSX, PDF, Print |
| **Permissions** | `reports:view` |

---

### 4.18 Order Fulfillment Report

| Field | Value |
|-------|-------|
| **Key** | `order-fulfillment` |
| **Purpose** | SO cycle time and fill performance |
| **Data sources** | `salesStore` (orders + shipments) |
| **Filters** | dateFrom/to, warehouse, customer |
| **Columns** | SO No, Confirmed At, Reserved At, Shipped At, Delivered At, Cycle Hours, Ordered Qty, Shipped Qty, Fill % |
| **Charts** | Avg cycle time trend; fill % distribution |
| **Export** | CSV, XLSX, PDF, Print |
| **Permissions** | `reports:view` |

```
fillPct = orderedQty > 0 ? (shippedQty / orderedQty) * 100 : 0
cycleHours = differenceInHours(shippedAt, confirmedAt)
```

---

### 4.19 Audit Report

| Field | Value |
|-------|-------|
| **Key** | `audit` |
| **Purpose** | Security/ops trail for demo walkthroughs |
| **Data sources** | `auditStore`, `userStore` |
| **Filters** | dateFrom/to, actorUserId, entityType, action |
| **Columns** | Timestamp, Actor, Action, Entity Type, Entity Id, Summary, IP/Device (demo stub) |
| **Charts** | Actions per day; top actors |
| **Export** | CSV, XLSX, PDF, Print |
| **Permissions** | `reports:view` + often `audit:view` / `audit:export` |

---

## 5. Dashboard KPIs (Executive Dashboard)

Source: `/app` widgets. All values derived from Zustand; refresh on store subscription.

| KPI Key | Label | Formula / definition | Unit | Primary stores |
|---------|-------|----------------------|------|----------------|
| `sku_active` | Active SKUs | `count(products where status=Active && !deletedAt)` | count | `productStore` |
| `stock_value` | On-hand value | `Σ (onHand * unitCost)` using settings valuation method | INR | `inventoryStore`, `productStore`, `settingsStore` |
| `available_units` | Available units | `Σ available` across balances | qty | `inventoryStore` |
| `low_stock` | Low stock items | distinct SKU-warehouse where lowStock | count | `inventoryStore`, `productStore` |
| `out_of_stock` | Out of stock | distinct where available ≤ 0 | count | `inventoryStore` |
| `open_po` | Open purchase orders | PO status in Submitted…Partially Received (not Closed/Cancelled) | count | `procurementStore` |
| `open_po_value` | Open PO value | Σ totals of open POs | INR | `procurementStore` |
| `open_so` | Open sales orders | SO not Closed/Cancelled/Delivered (policy: pre-Closed) | count | `salesStore` |
| `open_so_value` | Open SO value | Σ totals of open SOs | INR | `salesStore` |
| `pending_transfers` | Pending transfers | status in Requested…In Transit / Partially Received | count | `transferStore` |
| `in_transit_qty` | In-transit qty | Σ transfer line inTransitQty | qty | `transferStore` |
| `pending_approvals` | Approvals waiting | PO Submitted + Transfer Requested + SO needing approve (if any) | count | multi |
| `open_returns` | Open returns | returns not Closed | count | `returnsStore` |
| `expiring_batches` | Batches ≤ 30d | `selectExpiringSoon(30)` with qty > 0 | count | `batchStore` |
| `unread_alerts` | Unread notifications | `selectUnreadCount` | count | `notificationStore` |
| `grn_mtd` | GRNs this month | count GRN where month=current | count | `procurementStore` |
| `shipments_mtd` | Shipments MTD | count shipments MTD | count | `salesStore` |

**Delta display:** compare to previous 7-day window derived from ledger/orders timestamps when available; else hide delta.

### Dashboard charts

| Chart | Type | Series definition |
|-------|------|-------------------|
| Stock movement (14d) | Area/Line | Daily `Σ qty` of ledger by sign (in vs out) |
| Order volume (30d) | Grouped bar | Count PO created vs SO created per day |
| Stock value by warehouse | Bar | Valuation Σ per warehouse |
| Status attention | Donut | low / out / expiring / pending approvals |
| Fulfillment trend | Line | daily avg SO fill % |

Role weighting (Should): Sales Manager emphasizes SO KPIs; Procurement emphasizes PO; Finance emphasizes valuation; Warehouse emphasizes transfers/utilization.

---

## 6. `reportService` Contract

```ts
type ReportKey =
  | 'inventory-summary' | 'inventory-valuation' | 'stock-movement'
  | 'low-stock' | 'out-of-stock' | 'inventory-aging'
  | 'warehouse-performance' | 'warehouse-utilization'
  | 'purchase' | 'supplier-performance'
  | 'sales' | 'customer'
  | 'stock-adjustment' | 'transfer'
  | 'batch-expiry' | 'serial' | 'returns'
  | 'order-fulfillment' | 'audit'

interface ReportFilters { /* §2 */ }

interface ReportResult {
  key: ReportKey
  generatedAt: string
  filters: ReportFilters
  columns: ColumnDef[]
  rows: Record<string, unknown>[]
  summary: Record<string, number | string>
  charts: ChartSeries[]
}

buildReport(key: ReportKey, filters: ReportFilters): ReportResult
listReportCatalog(roleKey: string): CatalogItem[]  // permission-filtered
```

---

## 7. Implementation Checklist

- [ ] Catalog cards for all 19 report keys (§4)
- [ ] Runner with URL-synced filters
- [ ] Shared `DataTable` + `ChartCard` + `ExportMenu`
- [ ] Valuation method respects settings + override filter
- [ ] INR formatting everywhere monetary
- [ ] Export audit entries
- [ ] Dashboard KPIs match formulas above
- [ ] Empty states when filters yield zero rows
- [ ] Demo data footer disclaimer

---

## 8. Related Documents

| Doc | Topic |
|-----|-------|
| 08 | Available stock & ledger types |
| 09 | Store selectors |
| 11 | Report pages & components |
| 14 | Business rules affecting metrics |
| 15 | Seed volumes for realistic charts |
