# STOCKFLOW ERP — Modules & Feature Breakdown

| Attribute | Value |
|-----------|-------|
| **Product** | STOCKFLOW ERP |
| **Document** | 04 — Modules and Feature Breakdown |
| **Version** | 1.0 |
| **Status** | Implementation-ready |
| **Modules** | 18 |

This document is the **implementation blueprint** per module. Permission verbs: View, Create, Edit, Delete, Approve, Export, Manage Settings. Full matrix: `05-user-roles-and-permissions.md`.

---

## Global Status Workflows (Reference)

### Purchase Order (PO)

```
Draft → Submitted → Approved → Ordered → Partially Received → Received → Closed
                 ↘ Rejected
Any pre-Received (policy-gated) → Cancelled
```

### Sales Order (SO)

```
Draft → Confirmed → Reserved → Picking → Packed → Shipped → Delivered → Closed
                                                      ↘ Returns flow
Any pre-Shipped (policy-gated) → Cancelled
```

### Stock Transfer

```
Requested → Approved → Dispatched → In Transit → Partially Received → Received
          ↘ (reject back / Cancelled)
                                         ↘ Discrepancy
Any pre-Received (policy-gated) → Cancelled
```

---

# Module 1 — Executive Dashboard

### Purpose
Provide a role-aware command center of KPIs, risks, and shortcuts so managers see operational health in INR-context within seconds of login.

### Features
- KPI cards (stock value, open PO/SO, pending transfers, low stock, returns open)
- Trend charts (movements / orders)
- Attention lists (approvals, discrepancies, expiry-soon)
- Quick links to filtered module lists
- Optional role-weighted widget layout

### Screens / Pages
| Route (suggested) | Screen |
|-------------------|--------|
| `/app/dashboard` | Executive Dashboard |

### User Roles
All authenticated roles with Dashboard View (typically all nine).

### Permissions
| Verb | Notes |
|------|-------|
| View | See dashboard |
| Export | Export KPI snapshot / widgets if offered |
| Create/Edit/Delete/Approve/Manage Settings | N/A |

### Fields (widgets)
`kpiKey`, `label`, `value`, `unit` (INR/count), `deltaPct`, `severity`, `href`

### CRUD
Read-only aggregations from stores; no direct entity CRUD.

### Business Rules
- Monetary KPIs format with `en-IN` / ₹.
- Low stock = on-hand ≤ reorder level.
- Pending approvals count entities in Submitted/Requested awaiting Approve.

### Form Validations
N/A (filters only: date range optional).

### Search / Filter / Sort / Pagination
Optional date range; attention lists paginate (5–10 rows).

### Bulk Actions
None.

### Data Relationships
Reads Products, Inventory, Warehouses, Transfers, POs, SOs, Returns, Notifications, Finance snapshots.

### Status Workflows
None (displays others’ statuses).

### Notifications
Deep links from notification click land on dashboard or entity; dashboard shows unread highlight.

### Analytics
Primary analytics surface; chart color tokens (Electric Blue / Emerald / Amber).

### Empty / Error States
- Empty seed: “No operational data — reset demo.”
- Selector error: inline retry message.

### Confirmation Dialogs
None.

### Audit History
Dashboard views not audited; underlying data changes are.

### Dependencies
All operational modules’ stores; RBAC; theme.

---

# Module 2 — Product & SKU

### Purpose
Maintain the product master that drives inventory, purchasing, sales, barcode, and batch/serial behavior.

### Features
- SKU CRUD; Active/Inactive
- GST %, HSN/SAC-style code, INR cost/price
- Reorder level/qty; UoM; category
- Batch/serial tracking flags
- Barcode value field
- Inventory summary by warehouse on detail

### Screens / Pages
| Route | Screen |
|-------|--------|
| `/app/products` | Product list |
| `/app/products/new` | Create product |
| `/app/products/:id` | Product detail |
| `/app/products/:id/edit` | Edit product |

### User Roles
Super Admin, Inventory Manager (full); Operations/Warehouse/Procurement/Sales/Finance View as matrix; Auditor View; Staff limited View.

### Permissions
View, Create, Edit, Delete, Export (list); Approve N/A; Manage Settings N/A.

### Fields
| Field | Type | Notes |
|-------|------|-------|
| id | string | UUID |
| sku | string | unique |
| name | string | required |
| description | string | |
| category | string | |
| uom | string | e.g., PCS, KG, LTR |
| reorderLevel | number | ≥ 0 |
| reorderQty | number | ≥ 0 |
| unitCost | number | INR |
| unitPrice | number | INR |
| gstRate | number | % |
| hsnCode | string | |
| barcode | string | |
| trackBatch | boolean | |
| trackSerial | boolean | |
| status | enum | Active/Inactive |
| createdAt, updatedAt | ISO | |

### CRUD
Full CRUD for permitted roles; soft-deactivate preferred over hard delete when referenced.

### Business Rules
- `sku` unique case-insensitive.
- Cannot enable both conflicting policies if serial implies each unit unique (both flags allowed if product uses batch+serial).
- Delete blocked if open PO/SO/Transfer lines reference SKU.
- Inactive SKUs cannot be added to new PO/SO lines.

### Form Validations
Required: sku, name, uom, unitCost ≥ 0, unitPrice ≥ 0, gstRate 0–100; sku pattern alphanumeric/hyphen.

### Search / Filter / Sort / Pagination
Search name/sku/barcode; filter category/status/track flags; sort name/sku/updatedAt; page size 10–25.

### Bulk Actions
Bulk Active/Inactive; bulk Export selected.

### Data Relationships
Inventory balances; PO/SO/Transfer lines; Batch/Serial registers; Barcode; Valuation.

### Status Workflows
Product status: Active ↔ Inactive only.

### Notifications
Optional: created/updated toasts; low stock uses reorderLevel.

### Analytics
Category counts; top SKUs by value on dashboard/reports.

### Empty / Error States
Empty list CTA “Add product”; duplicate SKU error; referential delete error.

### Confirmation Dialogs
Delete / bulk deactivate confirmations.

### Audit History
Create/Update/Delete logged with field summary.

### Dependencies
Categories (simple enum/list); Settings tax defaults for gstRate prefills.

---

# Module 3 — Inventory

### Purpose
Show and control stock positions (on-hand, reserved, available) across warehouses; support adjustments with reason codes.

### Features
- Position list & detail
- Adjustments (±) with reason
- Low-stock flags
- Movement history
- Warehouse/location breakdown

### Screens / Pages
| Route | Screen |
|-------|--------|
| `/app/inventory` | Inventory positions |
| `/app/inventory/:id` | Position detail / movements |
| `/app/inventory/adjust` | Adjustment form (or modal) |

### User Roles
Inventory Manager, Warehouse Manager, Operations, Super Admin primary; others View per matrix; Staff may adjust if permitted.

### Permissions
View, Create (adjustment), Edit (adjustment notes/limited), Delete (rare; usually no delete of ledger—void via reverse adj), Export; Approve N/A.

### Fields (position)
`id`, `productId`, `warehouseId`, `locationId?`, `onHand`, `reserved`, `available` (computed), `updatedAt`  
**Adjustment:** `qtyDelta`, `reasonCode`, `notes`, `batchId?`, `serialIds?`

### CRUD
Positions created implicitly via receive/seed; adjustments are Create movements.

### Business Rules
- `available = onHand - reserved` (≥ 0 enforced).
- Default prevent negative onHand.
- Adjustment reasons: CycleCount, Damage, Found, Shrinkage, Correction, Other.
- Low stock when `onHand <= product.reorderLevel`.

### Form Validations
qtyDelta ≠ 0; reason required; warehouse+SKU required; serial count matches qty when trackSerial.

### Search / Filter / Sort / Pagination
Search SKU/name; filter warehouse, lowStock; sort onHand/available; paginate.

### Bulk Actions
Export selected; bulk “create PO suggestion” Should (optional).

### Data Relationships
Product, Warehouse, Transfers, PO receipts, SO issues, Returns, Batch/Serial, Finance valuation.

### Status Workflows
None beyond low-stock flag.

### Notifications
Low-stock alert on crossing threshold; adjustment toast.

### Analytics
Value on-hand; movement velocity for reports.

### Empty / Error States
No positions; adjustment rejected (insufficient stock).

### Confirmation Dialogs
Confirm large absolute adjustments (threshold in Settings).

### Audit History
Every adjustment audited.

### Dependencies
Products, Warehouses, Settings (negative stock policy).

---

# Module 4 — Warehouse

### Purpose
Maintain warehouse master data and location topology (zones/bins) for putaway, picking, and transfers.

### Features
- Warehouse CRUD
- Zones & bins
- Default warehouse
- Address + optional GSTIN
- Stock summary per warehouse

### Screens / Pages
| Route | Screen |
|-------|--------|
| `/app/warehouses` | List |
| `/app/warehouses/new` | Create |
| `/app/warehouses/:id` | Detail (zones/bins + stock summary) |
| `/app/warehouses/:id/edit` | Edit |

### User Roles
Warehouse Manager, Super Admin, Operations; Inventory View; Auditor View; Staff View limited.

### Permissions
View, Create, Edit, Delete, Export; Approve N/A.

### Fields
**Warehouse:** `code`, `name`, `type` (Main/Regional/Quarantine), `address`, `city`, `state`, `pincode`, `gstin?`, `isDefault`, `status`  
**Location:** `warehouseId`, `zone`, `bin`, `status`

### CRUD
Full CRUD; cascade rules for locations.

### Business Rules
- Unique warehouse `code`.
- Only one `isDefault` true.
- Delete blocked if stock > 0 or open transfers reference warehouse.
- Inactive warehouses cannot be transfer destination for new requests.

### Form Validations
Required code/name/city/state/pincode; pincode 6-digit India pattern; GSTIN regex light check.

### Search / Filter / Sort / Pagination
Search name/code/city; filter type/status; sort name; paginate.

### Bulk Actions
Export; bulk Activate/Deactivate.

### Data Relationships
Inventory, Transfers (from/to), PO receive warehouse, SO fulfill warehouse.

### Status Workflows
Active/Inactive.

### Notifications
Toast on save; optional “default warehouse changed.”

### Analytics
Stock value by warehouse widget.

### Empty / Error States
No warehouses CTA; delete blocked modal reason.

### Confirmation Dialogs
Delete warehouse; change default warehouse.

### Audit History
CRUD + default change audited.

### Dependencies
Settings default warehouse pointer.

---

# Module 5 — Stock Transfer

### Purpose
Move stock between warehouses under an approval and receipt workflow with discrepancy handling.

### Features
- Transfer request with lines
- Full status machine
- Partial receive
- Discrepancy notes
- Inventory updates on dispatch/receive
- Batch/serial selection when required

### Screens / Pages
| Route | Screen |
|-------|--------|
| `/app/transfers` | List |
| `/app/transfers/new` | Create request |
| `/app/transfers/:id` | Detail + timeline + actions |

### User Roles
Warehouse Manager (approve), Inventory/Operations, Staff (dispatch/receive ops), Super Admin; Auditor View.

### Permissions
View, Create, Edit (draft/requested fields), Delete (draft only), Approve, Export.

### Fields
`transferNo`, `fromWarehouseId`, `toWarehouseId`, `status`, `requestedBy`, `approvedBy?`, `lines[]` (`productId`, `qtyRequested`, `qtyDispatched`, `qtyReceived`, `batchId?`, `serialIds?`), `notes`, `discrepancyNotes?`, dates.

### CRUD
Create request; Edit while Requested/Draft-equivalent; Delete only early status; status transitions via actions.

### Business Rules
- from ≠ to warehouse.
- Approve reserved/dispatch decreases source available/onHand per timing rules: **Recommended:** on Dispatched, decrement source onHand; on Receive, increment destination.
- Partial receive → Partially Received; complete → Received.
- Qty received > dispatched → force Discrepancy path or cap.
- Cancel allowed before Received; not after Received.
- Reject from Requested → Cancelled (or Rejected alias mapped to Cancelled).

### Form Validations
≥1 line; qty > 0; warehouses required; tracked items require batch/serial.

### Search / Filter / Sort / Pagination
Search transferNo; filter status/from/to; sort date; paginate.

### Bulk Actions
Export; bulk print packing list Should.

### Data Relationships
Warehouses, Inventory, Products, Batch/Serial, Notifications, Audit.

### Status Workflows
**Requested → Approved → Dispatched → In Transit → Partially Received → Received / Discrepancy / Cancelled**  
Legal next-state buttons only.

### Notifications
On submit/approve/dispatch/receive/discrepancy to Warehouse/Inventory Managers.

### Analytics
Transfer cycle time; discrepancy rate in reports.

### Empty / Error States
No transfers CTA; insufficient source stock error.

### Confirmation Dialogs
Approve, Cancel, Mark Discrepancy, Final Receive.

### Audit History
Every status transition + line edits audited.

### Dependencies
Inventory engine; RBAC Approve; Notifications.

---

# Module 6 — Procurement & Purchase

### Purpose
Manage supplier purchases from draft through receipt and closure with GST-aware INR totals.

### Features
- PO CRUD + lines
- Status workflow including reject/cancel
- Partial receiving → inventory
- GST calculation
- Supplier linkage
- Approval gate

### Screens / Pages
| Route | Screen |
|-------|--------|
| `/app/procurement` | PO list |
| `/app/procurement/new` | Create PO |
| `/app/procurement/:id` | PO detail + receive UI |
| `/app/procurement/:id/edit` | Edit (Draft) |

### User Roles
Procurement Manager, Super Admin, Operations; Finance View/Export; Warehouse receive assist; Auditor View.

### Permissions
View, Create, Edit, Delete (Draft), Approve, Export.

### Fields
`poNumber`, `supplierId`, `warehouseId`, `status`, `orderDate`, `expectedDate`, `lines[]` (`productId`, `qty`, `receivedQty`, `rate`, `gstRate`, `lineTotal`), `subTotal`, `taxTotal`, `grandTotal`, `rejectReason?`, `notes`

### CRUD
Create/Edit in Draft; Submit advances; Delete Draft only.

### Business Rules
- Workflow: **Draft → Submitted → Approved → Ordered → Partially Received → Received → Closed**; **Reject** from Submitted; **Cancel** before Received (confirm).
- Receive qty cumulative; partial vs full drives status.
- Receiving increments inventory (and batch/serial).
- Closed immutable by default.
- Inactive supplier/SKU blocked on new lines.

### Form Validations
Supplier/warehouse required; ≥1 line; qty>0; rate≥0; dates valid.

### Search / Filter / Sort / Pagination
Search poNumber/supplier; filter status/date; sort; paginate; Export.

### Bulk Actions
Export CSV; bulk Submit drafts Should.

### Data Relationships
Supplier, Product, Warehouse, Inventory, Finance, Notifications, Audit.

### Status Workflows
See Global PO workflow; UI exposes only legal transitions per role.

### Notifications
Submitted → approvers; Approved/Ordered/Received events.

### Analytics
Spend by supplier; open PO value.

### Empty / Error States
Empty list CTA; receive overage error.

### Confirmation Dialogs
Submit, Approve, Reject, Cancel, Close, Receive confirm.

### Audit History
All transitions + receive postings.

### Dependencies
Supplier, Inventory, Finance GST helpers, RBAC.

---

# Module 7 — Supplier

### Purpose
Master data for vendors used in procurement and performance views.

### Features
- Supplier CRUD
- GSTIN & contacts
- PO history summary
- Status Active/Inactive
- Optional rating

### Screens / Pages
| Route | Screen |
|-------|--------|
| `/app/suppliers` | List |
| `/app/suppliers/new` | Create |
| `/app/suppliers/:id` | Detail + PO history |
| `/app/suppliers/:id/edit` | Edit |

### User Roles
Procurement Manager, Super Admin; Finance/Operations View; Auditor View.

### Permissions
View, Create, Edit, Delete, Export.

### Fields
`code`, `name`, `contactName`, `email`, `phone`, `address`, `city`, `state`, `pincode`, `gstin`, `paymentTerms`, `rating?`, `status`

### CRUD
Full CRUD with referential checks.

### Business Rules
- Unique code.
- Delete/block if open POs exist.
- Inactive cannot be selected on new POs.

### Form Validations
Required name/code; email format; phone pattern; GSTIN regex; pincode 6 digits.

### Search / Filter / Sort / Pagination
Search name/code/gstin; filter status; sort name; paginate.

### Bulk Actions
Export; bulk status.

### Data Relationships
POs; Finance payables summary (display).

### Status Workflows
Active/Inactive.

### Notifications
Toasts only.

### Analytics
PO count/value per supplier in reports.

### Empty / Error States
CTA create; referential delete error.

### Confirmation Dialogs
Delete confirm.

### Audit History
CRUD audited.

### Dependencies
Procurement module.

---

# Module 8 — Sales & Order

### Purpose
Capture and fulfill customer demand with reservation, pick/pack/ship, GST totals, and cancel/returns linkage.

### Features
- SO CRUD + lines
- Full SO status machine
- Stock reservation & issue
- GST INR totals
- Operational updates for Staff
- Cancel + start Return

### Screens / Pages
| Route | Screen |
|-------|--------|
| `/app/sales` | SO list |
| `/app/sales/new` | Create SO |
| `/app/sales/:id` | Detail + fulfillment actions |
| `/app/sales/:id/edit` | Edit Draft |

### User Roles
Sales Manager, Super Admin, Operations; Warehouse Staff (Picking/Packed); Finance View; Auditor View.

### Permissions
View, Create, Edit, Delete (Draft), Approve (Confirm if modeled as approve), Export.

### Fields
`soNumber`, `customerId`, `warehouseId`, `status`, `orderDate`, `promiseDate`, `lines[]` (`productId`, `qty`, `shippedQty`, `rate`, `gstRate`, `lineTotal`), totals, `notes`, `cancelReason?`

### CRUD
Create/Edit Draft; Delete Draft; status actions thereafter.

### Business Rules
- Workflow: **Draft → Confirmed → Reserved → Picking → Packed → Shipped → Delivered → Closed**.
- Confirm/Reserve checks available qty; Settings decide block vs warn.
- Reserved increases `reserved`; Ship/Deliver decreases onHand & reserved.
- Cancel allowed before Shipped; after Delivered use Returns.
- Closed after Delivered when no open returns (or explicit close).

### Form Validations
Customer/warehouse required; ≥1 line; qty>0; rates≥0.

### Search / Filter / Sort / Pagination
Search soNumber/customer; filter status/date; sort; paginate; Export.

### Bulk Actions
Export; print packing slip Should.

### Data Relationships
Customer, Inventory, Product, Batch/Serial, Returns, Finance, Notifications, Audit.

### Status Workflows
See Global SO workflow; returns branch after Delivered.

### Notifications
Confirmed, reserved shortfall, shipped, delivered.

### Analytics
Sales value; fulfillment cycle time.

### Empty / Error States
CTA; insufficient stock modal.

### Confirmation Dialogs
Confirm, Cancel, Ship, Deliver, Close.

### Audit History
Transitions + line changes.

### Dependencies
Inventory reservation logic; Customers; RBAC; Returns.

---

# Module 9 — Customer

### Purpose
Maintain customer master for sales, GST identity, and order history.

### Features
- Customer CRUD
- Billing/shipping addresses
- GSTIN, credit limit optional
- SO history

### Screens / Pages
| Route | Screen |
|-------|--------|
| `/app/customers` | List |
| `/app/customers/new` | Create |
| `/app/customers/:id` | Detail + orders |
| `/app/customers/:id/edit` | Edit |

### User Roles
Sales Manager, Super Admin; Finance/Operations View; Auditor View.

### Permissions
View, Create, Edit, Delete, Export.

### Fields
`code`, `name`, `contactName`, `email`, `phone`, `billingAddress`, `shippingAddress`, `city`, `state`, `pincode`, `gstin`, `creditLimit?`, `status`

### CRUD
Full CRUD with open-SO checks.

### Business Rules
- Unique code; inactive blocked on new SOs; delete blocked with open SOs.

### Form Validations
Name/code required; email/phone/GSTIN/pincode patterns.

### Search / Filter / Sort / Pagination
Search name/code/gstin; filter status; sort; paginate.

### Bulk Actions
Export; bulk status.

### Data Relationships
Sales Orders; Returns; Finance receivables display.

### Status Workflows
Active/Inactive.

### Notifications
Toasts.

### Analytics
Revenue by customer in reports.

### Empty / Error States
CTA; referential errors.

### Confirmation Dialogs
Delete.

### Audit History
CRUD audited.

### Dependencies
Sales module.

---

# Module 10 — Barcode & QR

### Purpose
Simulate enterprise label generation and code lookup for SKUs/locations to support warehouse operations demos.

### Features
- Generate barcode/QR for SKU (and location)
- Manual/camera/file input lookup
- Label preview / print-friendly
- Navigate to product/inventory

### Screens / Pages
| Route | Screen |
|-------|--------|
| `/app/barcode` | Tools hub |
| `/app/barcode/generate` | Generator + preview |
| `/app/barcode/scan` | Scan / lookup |

### User Roles
Warehouse Manager/Staff, Inventory Manager, Operations, Super Admin; others per matrix.

### Permissions
View, Create (generate labels), Export/print; Edit/Delete N/A; Approve N/A.

### Fields
`codeType` (Barcode/QR), `payload`, `entityType`, `entityId`, `labelSize`

### CRUD
No persistent entity required beyond optional saved label presets; generator is tooling.

### Business Rules
- Payload defaults to product.barcode or sku.
- Lookup resolves product then inventory positions.
- RBAC View required.

### Form Validations
Non-empty payload; known entity when generating from picker.

### Search / Filter / Sort / Pagination
Recent lookups list (local).

### Bulk Actions
Bulk generate for selected SKUs Should.

### Data Relationships
Product, Inventory, Warehouse locations.

### Status Workflows
None.

### Notifications
Lookup miss toast.

### Analytics
Optional scan count (demo metric).

### Empty / Error States
Code not found; camera permission denied → manual entry.

### Confirmation Dialogs
None critical.

### Audit History
Optional “label printed” event Should.

### Dependencies
Product barcodes; optional JS barcode library.

---

# Module 11 — Batch & Serial

### Purpose
Track lot/batch and serialized inventory for compliance-style demos (expiry, uniqueness).

### Features
- Batch register (qty, mfg, expiry)
- Serial register (unique, status)
- Enforce on transfer/SO/PO receive for tracked SKUs
- Expiry-soon alerts

### Screens / Pages
| Route | Screen |
|-------|--------|
| `/app/batches` | Batch list |
| `/app/batches/:id` | Batch detail |
| `/app/serials` | Serial list |
| `/app/serials/:id` | Serial detail |

### User Roles
Inventory Manager, Warehouse Manager, Operations, Super Admin; Staff operational assign; Auditor View.

### Permissions
View, Create, Edit, Export; Delete restricted (only unused); Approve N/A.

### Fields
**Batch:** `batchCode`, `productId`, `warehouseId`, `qty`, `mfgDate`, `expiryDate`, `status`  
**Serial:** `serialNo`, `productId`, `warehouseId`, `batchId?`, `status` (Available/Reserved/Shipped/Scrapped)

### CRUD
Create on receive; Edit limited metadata; status changes via flows.

### Business Rules
- Serial uniqueness per product (global demo).
- Cannot ship serial not Available.
- Expiry-soon: expiryDate within N days (Settings).
- Transfer/SO must pick batch/serial when product flags set.

### Form Validations
Required codes; expiry ≥ mfg; qty > 0 for batches.

### Search / Filter / Sort / Pagination
Search code; filter product/warehouse/expiry window/status; sort expiry; paginate.

### Bulk Actions
Export; bulk scrap Should (confirm).

### Data Relationships
Product flags; Inventory qty; PO/SO/Transfer lines; Notifications.

### Status Workflows
Serial: Available → Reserved → Shipped (or Scrapped). Batch: Open → Quarantine → Closed.

### Notifications
Expiry-soon Amber alerts.

### Analytics
Expiring value report.

### Empty / Error States
No batches CTA via receive; duplicate serial error.

### Confirmation Dialogs
Scrap serials; quarantine batch.

### Audit History
Assignments and status changes audited.

### Dependencies
Product track flags; Inventory; Notifications.

---

# Module 12 — Returns

### Purpose
Handle post-delivery customer returns, restock inventory, and capture reason codes.

### Features
- Create RMA against SO
- Approval + receive + close
- Restock with batch/serial
- Value impact for finance views

### Screens / Pages
| Route | Screen |
|-------|--------|
| `/app/returns` | List |
| `/app/returns/new` | Create return |
| `/app/returns/:id` | Detail + actions |

### User Roles
Sales Manager, Warehouse (receive), Super Admin, Operations; Finance View; Auditor View.

### Permissions
View, Create, Edit, Delete (early), Approve, Export.

### Fields
`returnNo`, `soId`, `customerId`, `status`, `reasonCode`, `lines[]` (`productId`, `qty`, `batchId?`, `serialIds?`), `notes`, totals

### CRUD
Create from eligible SO; Edit Requested; status actions.

### Business Rules
- Eligible SO: Delivered or Closed.
- Return qty ≤ delivered qty − prior returned qty.
- Workflow: **Requested → Approved → Received → Closed** (+ Rejected/Cancelled).
- Received restocks onHand; serials return to Available.

### Form Validations
SO required; reason required; qty>0; line SKUs subset of SO.

### Search / Filter / Sort / Pagination
Search returnNo/SO/customer; filter status; sort; paginate.

### Bulk Actions
Export.

### Data Relationships
SO, Customer, Inventory, Batch/Serial, Finance, Notifications, Audit.

### Status Workflows
As above; Rejected/Cancelled terminal.

### Notifications
Requested → approver; Received → inventory/sales.

### Analytics
Return rate % in reports.

### Empty / Error States
No eligible SO; over-return qty error.

### Confirmation Dialogs
Approve, Reject, Receive, Cancel.

### Audit History
All transitions audited.

### Dependencies
Sales, Inventory, RBAC Approve.

---

# Module 13 — Inventory Valuation & Finance

### Purpose
Present INR inventory valuation and GST-oriented purchase/sales summaries for finance demos (not statutory filing).

### Features
- On-hand valuation by SKU/warehouse/category
- Method toggle: Weighted Average / FIFO illustration
- GST summary views (input/output tax style totals)
- Export valuation

### Screens / Pages
| Route | Screen |
|-------|--------|
| `/app/finance` | Finance hub |
| `/app/finance/valuation` | Valuation table |
| `/app/finance/gst-summary` | GST summary |
| `/app/finance/purchase-sales` | PO/SO financial summary |

### User Roles
Finance Manager, Super Admin; Operations/others View per matrix; Auditor View+Export.

### Permissions
View, Export; Create/Edit/Delete/Approve generally N/A; Manage Settings only if tax defaults linked.

### Fields
`asOfDate`, `method`, `productId`, `warehouseId`, `qty`, `unitCost`, `value`, `gstTaxable`, `gstAmount`

### CRUD
Read models computed from Inventory + cost layers / product unitCost.

### Business Rules
- Default currency INR.
- Weighted average uses product/moving cost snapshot in seed.
- FIFO illustration uses layered receipts if seed provides layers; else show explanatory empty.
- No GL posting.

### Form Validations
Method required; date ≤ today.

### Search / Filter / Sort / Pagination
Filter warehouse/category; sort value; paginate; Export CSV.

### Bulk Actions
Export all filtered.

### Data Relationships
Inventory, Products, PO receipts (layers), SO COGS display, Returns.

### Status Workflows
None.

### Notifications
Optional valuation recalc toast.

### Analytics
Core finance analytics surface.

### Empty / Error States
No layers message; zero inventory.

### Confirmation Dialogs
None.

### Audit History
Exports may log “Exported valuation.”

### Dependencies
Inventory, Products, Settings tax; Reports export util.

---

# Module 14 — Reports & Analytics

### Purpose
Centralize filterable operational/financial reports with client-side export.

### Features
- Report catalog
- Shared filter bar (date, warehouse, status)
- Tables + simple charts
- CSV/JSON export
- Print-friendly view

### Screens / Pages
| Route | Screen |
|-------|--------|
| `/app/reports` | Catalog |
| `/app/reports/:reportKey` | Report runner |

### Suggested report keys
`inventory-position`, `low-stock`, `po-status`, `so-status`, `transfers`, `valuation`, `supplier-summary`, `customer-summary`, `audit-extract`

### User Roles
Per Export/View matrix; Auditor strong on audit-extract; Finance on valuation.

### Permissions
View, Export; others N/A.

### Fields
Report-specific columns; common filters: `from`, `to`, `warehouseId`, `status`.

### CRUD
N/A.

### Business Rules
- Results RBAC-filtered.
- Export only with Export verb.
- Large exports capped with warning (e.g., 5k rows).

### Form Validations
Valid date range (from ≤ to).

### Search / Filter / Sort / Pagination
All reports; client sort; paginate preview; export full filtered set.

### Bulk Actions
N/A (export is the action).

### Data Relationships
All modules as sources.

### Status Workflows
N/A (displays statuses).

### Notifications
Export success toast.

### Analytics
Module definition *is* analytics.

### Empty / Error States
No rows; unknown reportKey.

### Confirmation Dialogs
None (except huge export warn).

### Audit History
Export events logged.

### Dependencies
All stores; Export util; Charts; RBAC.

---

# Module 15 — Notifications & Alerts

### Purpose
Deliver in-app operational awareness (approvals, stock, discrepancies, expiry).

### Features
- Notification center drawer/page
- Unread badge
- Mark read / mark all
- Deep link to entity
- Event producers from other modules
- Toasts for immediate feedback

### Screens / Pages
| Route | Screen |
|-------|--------|
| `/app/notifications` | Full list |
| Header bell | Popover |

### User Roles
All authenticated; content relevance may be role-tagged.

### Permissions
View, Edit (read state); Delete optional (clear); others N/A.

### Fields
`id`, `type`, `title`, `body`, `severity` (info/warn/danger), `entityType`, `entityId`, `roleTargets[]?`, `read`, `createdAt`

### CRUD
System Create; user Edit read flag; optional Delete/clear.

### Business Rules
- Producers: low stock, PO/SO/Transfer approvals & discrepancies, expiry-soon, receive complete.
- Filter center by unread.
- Persist notifications.

### Form Validations
N/A.

### Search / Filter / Sort / Pagination
Filter unread/type; sort newest; paginate.

### Bulk Actions
Mark all read; clear read Should.

### Data Relationships
All workflow modules.

### Status Workflows
Unread → Read.

### Notifications
Self.

### Analytics
Unread count KPI optional.

### Empty / Error States
“You’re all caught up.”

### Confirmation Dialogs
Clear all confirm.

### Audit History
Not required for read marks; producers already audited.

### Dependencies
Zustand notifications slice; Router deep links.

---

# Module 16 — User & Team

### Purpose
Administer demo users and roles for walkthroughs; showcase RBAC assignment UI.

### Features
- List nine seeded users
- View role & status
- Super Admin edit role/display name
- Optional add demo user
- No real password mgmt (`Demo@123`)

### Screens / Pages
| Route | Screen |
|-------|--------|
| `/app/users` | User list |
| `/app/users/:id` | User detail |
| `/app/users/:id/edit` | Edit (Admin) |

### User Roles
Super Admin Manage; Auditor may View if matrix allows; others denied.

### Permissions
View, Create, Edit, Delete (optional), Manage Settings N/A; Approve N/A; Export optional.

### Fields
`id`, `name`, `email`, `role`, `status`, `lastLoginAt?`

### CRUD
Seeded users; Admin may Edit role/name; Create optional demo user.

### Business Rules
- Emails unique.
- Cannot demote last Super Admin (keep ≥1).
- Password always demo constant.
- Staff/Auditor cannot open routes.

### Form Validations
Email format; role enum required; name required.

### Search / Filter / Sort / Pagination
Search name/email; filter role/status; sort name.

### Bulk Actions
Export user list Should.

### Data Relationships
Auth session; Audit actor identity; RBAC.

### Status Workflows
Active/Inactive (inactive cannot login).

### Notifications
Toast on save.

### Analytics
N/A.

### Empty / Error States
Should not be empty (seed); guard message if filtered none.

### Confirmation Dialogs
Deactivate user; role change.

### Audit History
Role/name changes audited.

### Dependencies
Auth seed; permission map.

---

# Module 17 — Audit Logs

### Purpose
Immutable, filterable activity trail for compliance-style demos and Auditor persona.

### Features
- Append-only log viewer
- Filters: date, actor, entity, action
- Diff/summary snippet
- Export
- No edit/delete in UI

### Screens / Pages
| Route | Screen |
|-------|--------|
| `/app/audit` | Audit explorer |
| `/app/audit/:id` | Entry detail |

### User Roles
Auditor, Super Admin; Finance/Ops View per matrix.

### Permissions
View, Export only (no Create from UI—system writes; no Edit/Delete/Approve).

### Fields
`id`, `timestamp`, `actorEmail`, `actorRole`, `action`, `entityType`, `entityId`, `summary`, `metadata?`

### CRUD
System Create only; UI Read/Export.

### Business Rules
- UI immutability enforced.
- High-volume: paginate; retain seed + session logs in persist.
- Actions enum: CREATE, UPDATE, DELETE, STATUS_CHANGE, APPROVE, REJECT, CANCEL, LOGIN, EXPORT, RESET_SEED, SETTINGS_CHANGE.

### Form Validations
Filter dates valid.

### Search / Filter / Sort / Pagination
Full-text on summary; filters; sort timestamp desc; paginate.

### Bulk Actions
Export filtered.

### Data Relationships
All modules as producers; Users as actors.

### Status Workflows
N/A.

### Notifications
N/A.

### Analytics
Action counts by type (small chart Should).

### Empty / Error States
No entries for filters.

### Confirmation Dialogs
None.

### Audit History
Self (cannot audit-delete).

### Dependencies
Central `logAudit()` helper used by all mutations.

---

# Module 18 — Settings

### Purpose
Organization defaults, tax/locale, stock policies, theme, and demo seed reset.

### Features
- Org profile (name, address, GSTIN)
- Locale currency INR / en-IN
- Default warehouse; default GST %
- Negative stock policy; expiry warning days
- Theme light/dark
- Seed version + **Reset demo data**
- About/portfolio disclaimer (frontend-only)

### Screens / Pages
| Route | Screen |
|-------|--------|
| `/app/settings` | Settings hub (tabs) |
| `/app/settings/organization` | Org profile |
| `/app/settings/inventory` | Stock policies |
| `/app/settings/appearance` | Theme |
| `/app/settings/demo` | Seed reset |

### User Roles
Super Admin Manage Settings; others may View summary if allowed.

### Permissions
View, Manage Settings (covers Edit of settings); Export N/A; Approve N/A.

### Fields
`orgName`, `orgAddress`, `orgGstin`, `defaultWarehouseId`, `defaultGstRate`, `allowNegativeStock`, `expiryWarningDays`, `theme`, `seedVersion`, `updatedAt`

### CRUD
Singleton settings Update; Reset replaces entity stores.

### Business Rules
- Only Manage Settings can mutate.
- Reset requires typed confirm string (e.g., `RESET`) or strong confirm dialog.
- Theme persists; reset may keep theme (document choice in FR-SEED-04).
- GSTIN pattern validation.

### Form Validations
GST rate 0–100; expiry days ≥ 0; orgName required.

### Search / Filter / Sort / Pagination
N/A.

### Bulk Actions
N/A.

### Data Relationships
Defaults consumed by Products/PO/SO forms; Warehouse default; Theme shell; Seed all modules.

### Status Workflows
N/A.

### Notifications
Toast saved; warning toast after reset.

### Analytics
N/A.

### Empty / Error States
Invalid GSTIN; reset failure message.

### Confirmation Dialogs
**Reset demo data** destructive confirm; theme is instant.

### Audit History
SETTINGS_CHANGE and RESET_SEED audited (post-reset, seed may include baseline audit).

### Dependencies
All modules (defaults + reset); Auth Admin gate.

---

## Cross-Module Dependency Map (Summary)

```
Products ← Inventory ← Transfers / PO Receive / SO Issue / Returns
Warehouse ← Inventory / Transfers / PO / SO
Supplier ← PO
Customer ← SO ← Returns
Batch/Serial ← Inventory movements
Finance ← Inventory + PO/SO totals
Reports ← all
Notifications ← workflows
Audit ← all mutations
Settings → defaults + reset → all
Users/RBAC → gates all UI
```

---

## Implementation Notes (Frontend-Only)

1. Each module should map to a Zustand slice (or grouped domain store) with `persist`.  
2. Status buttons must be derived from a pure `getNextStates(entity, role)` helper.  
3. Shared DataTable, Form, ConfirmDialog, EmptyState, StatusBadge components.  
4. INR via `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })`.  
5. Seed fixtures must pre-create entities in multiple statuses for demos without clicking twenty times.

---

## Document Control

| Version | Date | Notes |
|---------|------|-------|
| 1.0 | 2026-03-15 | Complete 18-module breakdown |
