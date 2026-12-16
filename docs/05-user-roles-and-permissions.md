# STOCKFLOW ERP — User Roles & Permissions

| Attribute | Value |
|-----------|-------|
| **Product** | STOCKFLOW ERP |
| **Document** | 05 — User Roles and Permissions |
| **Version** | 1.0 |
| **Status** | Implementation-ready |

---

## 1. Purpose

Define the **RBAC model** for STOCKFLOW ERP: nine demo roles, seven permission verbs, enforcement layers (sidebar, routes, buttons, approvals), and the full **role × module × verb** matrix. Implementation must treat this matrix as the single source of truth (typed map in code).

---

## 2. Demo Accounts

| Role | Email | Password | OTP |
|------|-------|----------|-----|
| Super Admin | `admin@stockflow.demo` | `Demo@123` | `123456` |
| Warehouse Manager | `warehouse@stockflow.demo` | `Demo@123` | `123456` |
| Inventory Manager | `inventory@stockflow.demo` | `Demo@123` | `123456` |
| Procurement Manager | `procurement@stockflow.demo` | `Demo@123` | `123456` |
| Sales Manager | `sales@stockflow.demo` | `Demo@123` | `123456` |
| Finance Manager | `finance@stockflow.demo` | `Demo@123` | `123456` |
| Operations Manager | `operations@stockflow.demo` | `Demo@123` | `123456` |
| Auditor | `auditor@stockflow.demo` | `Demo@123` | `123456` |
| Warehouse Staff | `staff@stockflow.demo` | `Demo@123` | `123456` |

---

## 3. Permission Verbs

| Verb | Code | Meaning |
|------|------|---------|
| **View** | `view` | See module in sidebar; open routes; read lists/details |
| **Create** | `create` | Create new entities / start workflows |
| **Edit** | `edit` | Update fields / operational status advances that are not Approve |
| **Delete** | `delete` | Remove entities where business rules allow |
| **Approve** | `approve` | Approve / reject gated workflow steps |
| **Export** | `export` | CSV/JSON/print export from lists & reports |
| **Manage Settings** | `manage_settings` | Mutate organization settings, theme policies, seed reset |

**Notes**

- Absence of a verb ⇒ control hidden **or** disabled + toast on forced action.  
- `approve` includes reject actions on the same gated step.  
- System-generated audit writes do not require user `create` on Audit module.  
- Dashboard View is granted to all roles that can authenticate into the shell.

---

## 4. Modules (matrix keys)

| Key | Module |
|-----|--------|
| `dashboard` | Executive Dashboard |
| `products` | Product & SKU |
| `inventory` | Inventory |
| `warehouses` | Warehouse |
| `transfers` | Stock Transfer |
| `procurement` | Procurement & Purchase |
| `suppliers` | Supplier |
| `sales` | Sales & Order |
| `customers` | Customer |
| `barcode` | Barcode & QR |
| `batch_serial` | Batch & Serial |
| `returns` | Returns |
| `finance` | Inventory Valuation & Finance |
| `reports` | Reports & Analytics |
| `notifications` | Notifications & Alerts |
| `users` | User & Team |
| `audit` | Audit Logs |
| `settings` | Settings |

---

## 5. Role Summaries

### 5.1 Super Admin
- Full operational control plus **exclusive** users write and settings manage.  
- Finance create/edit for payments; seed reset.  
- Primary “god mode” walkthrough account.

### 5.2 Warehouse Manager
- Owns warehouses, transfers (including Approve), barcode, strong inventory View/Edit.  
- Limited procurement/sales visibility for receiving/fulfillment context.  
- No user admin; no settings manage.

### 5.3 Inventory Manager
- Owns products, inventory adjustments, batch/serial.  
- Views warehouses/transfers; may Create transfer requests; Approve transfers optional **No** (Warehouse Manager approves)—matrix: Inventory Manager **no Approve** on transfers unless noted—see matrix (Edit/Create yes, Approve no).  
- Finance valuation View; Reports Export for stock reports.

### 5.4 Procurement Manager
- Owns suppliers + POs (Create/Edit/Delete Draft/Approve).  
- Inventory/Warehouse View for receiving context; limited sales View.  
- Finance View for PO value; Reports Export.

### 5.5 Sales Manager
- Owns customers + SOs + returns (Approve).  
- Inventory View for availability; no warehouse master Delete.  
- Finance View for SO value; Reports Export.

### 5.6 Finance Manager
- Owns **finance create/edit** (invoice payments, AR/AP) + strong Reports Export.  
- View valuation-linked modules (products, inventory, procurement, sales, customers, suppliers, returns).  
- **No** warehouses, transfers, barcode, batch_serial (floor ops).  
- No Users; audit view without export; Settings View only (no Manage).  
- Distinct from Auditor: can post payments; cannot review users or export audit.

### 5.7 Operations Manager
- Cross-functional **workflow orchestrator**: Create/Edit/Approve on transfers, procurement, sales, returns.  
- Inventory adjustments yes; **no** master-data Create/Delete on products, suppliers, customers, warehouses (specialists own those).  
- No Users manage; Settings View only.  
- Dashboard power user for approvals.

### 5.8 Auditor
- **Read-only** across modules granted View.  
- **Export** on Reports + Audit (+ finance browse).  
- **Users View + Export** for access reviews.  
- **No** Settings; **No** Create, Edit, Delete, Approve, Manage Settings; **No** notification edit.  
- Primary home: Audit Logs + report extracts. Distinct from Finance: no payment posting.

### 5.9 Warehouse Staff
- **Restricted operational** role: View inventory/warehouses/transfers/sales (fulfillment)/barcode/batch_serial/notifications/dashboard.  
- **Edit** on transfers & sales for pick/pack/receive-style advances; Create adjustments limited.  
- **No** Delete, Approve, Users, Settings manage, master data Create on products/suppliers/customers.  
- No Finance except none or minimal View—matrix: **no** finance; **no** reports export (View reports denied or view-only without export—see matrix: no reports).

---

## 6. Full Permission Matrix

Legend: **Y** = allowed · **–** = denied

### 6.1 Super Admin

| Module | View | Create | Edit | Delete | Approve | Export | Manage Settings |
|--------|:----:|:------:|:----:|:------:|:-------:|:------:|:---------------:|
| dashboard | Y | – | – | – | – | Y | – |
| products | Y | Y | Y | Y | – | Y | – |
| inventory | Y | Y | Y | Y | – | Y | – |
| warehouses | Y | Y | Y | Y | – | Y | – |
| transfers | Y | Y | Y | Y | Y | Y | – |
| procurement | Y | Y | Y | Y | Y | Y | – |
| suppliers | Y | Y | Y | Y | – | Y | – |
| sales | Y | Y | Y | Y | Y | Y | – |
| customers | Y | Y | Y | Y | – | Y | – |
| barcode | Y | Y | Y | – | – | Y | – |
| batch_serial | Y | Y | Y | Y | – | Y | – |
| returns | Y | Y | Y | Y | Y | Y | – |
| finance | Y | Y | Y | – | – | Y | – |
| reports | Y | – | – | – | – | Y | – |
| notifications | Y | – | Y | Y | – | – | – |
| users | Y | Y | Y | Y | – | Y | – |
| audit | Y | – | – | – | – | Y | – |
| settings | Y | – | – | – | – | – | Y |

> Super Admin `Edit` on notifications = mark read/clear; `manage_settings` implies full settings mutation + seed reset.

### 6.2 Warehouse Manager

| Module | View | Create | Edit | Delete | Approve | Export | Manage Settings |
|--------|:----:|:------:|:----:|:------:|:-------:|:------:|:---------------:|
| dashboard | Y | – | – | – | – | Y | – |
| products | Y | – | – | – | – | Y | – |
| inventory | Y | Y | Y | – | – | Y | – |
| warehouses | Y | Y | Y | Y | – | Y | – |
| transfers | Y | Y | Y | Y | Y | Y | – |
| procurement | Y | – | Y | – | – | Y | – |
| suppliers | Y | – | – | – | – | – | – |
| sales | Y | – | Y | – | – | Y | – |
| customers | Y | – | – | – | – | – | – |
| barcode | Y | Y | – | – | – | Y | – |
| batch_serial | Y | Y | Y | – | – | Y | – |
| returns | Y | – | Y | – | – | Y | – |
| finance | Y | – | – | – | – | – | – |
| reports | Y | – | – | – | – | Y | – |
| notifications | Y | – | Y | – | – | – | – |
| users | – | – | – | – | – | – | – |
| audit | Y | – | – | – | – | Y | – |
| settings | Y | – | – | – | – | – | – |

**Notes:** Procurement/Sales `Edit` = receive/fulfillment operational fields only (UI should limit editable fields). Returns `Edit` = warehouse receive steps.

### 6.3 Inventory Manager

| Module | View | Create | Edit | Delete | Approve | Export | Manage Settings |
|--------|:----:|:------:|:----:|:------:|:-------:|:------:|:---------------:|
| dashboard | Y | – | – | – | – | Y | – |
| products | Y | Y | Y | Y | – | Y | – |
| inventory | Y | Y | Y | – | – | Y | – |
| warehouses | Y | – | – | – | – | Y | – |
| transfers | Y | Y | Y | – | – | Y | – |
| procurement | Y | – | – | – | – | Y | – |
| suppliers | Y | – | – | – | – | – | – |
| sales | Y | – | – | – | – | – | – |
| customers | – | – | – | – | – | – | – |
| barcode | Y | Y | – | – | – | Y | – |
| batch_serial | Y | Y | Y | Y | – | Y | – |
| returns | Y | – | Y | – | – | Y | – |
| finance | Y | – | – | – | – | Y | – |
| reports | Y | – | – | – | – | Y | – |
| notifications | Y | – | Y | – | – | – | – |
| users | – | – | – | – | – | – | – |
| audit | Y | – | – | – | – | Y | – |
| settings | Y | – | – | – | – | – | – |

### 6.4 Procurement Manager

| Module | View | Create | Edit | Delete | Approve | Export | Manage Settings |
|--------|:----:|:------:|:----:|:------:|:-------:|:------:|:---------------:|
| dashboard | Y | – | – | – | – | Y | – |
| products | Y | – | – | – | – | Y | – |
| inventory | Y | – | – | – | – | Y | – |
| warehouses | Y | – | – | – | – | – | – |
| transfers | Y | – | – | – | – | – | – |
| procurement | Y | Y | Y | Y | Y | Y | – |
| suppliers | Y | Y | Y | Y | – | Y | – |
| sales | – | – | – | – | – | – | – |
| customers | – | – | – | – | – | – | – |
| barcode | – | – | – | – | – | – | – |
| batch_serial | – | – | – | – | – | – | – |
| returns | – | – | – | – | – | – | – |
| finance | Y | – | – | – | – | Y | – |
| reports | Y | – | – | – | – | Y | – |
| notifications | Y | – | Y | – | – | – | – |
| users | – | – | – | – | – | – | – |
| audit | Y | – | – | – | – | Y | – |
| settings | Y | – | – | – | – | – | – |

### 6.5 Sales Manager

| Module | View | Create | Edit | Delete | Approve | Export | Manage Settings |
|--------|:----:|:------:|:----:|:------:|:-------:|:------:|:---------------:|
| dashboard | Y | – | – | – | – | Y | – |
| products | Y | – | – | – | – | Y | – |
| inventory | Y | – | – | – | – | Y | – |
| warehouses | – | – | – | – | – | – | – |
| transfers | – | – | – | – | – | – | – |
| procurement | – | – | – | – | – | – | – |
| suppliers | – | – | – | – | – | – | – |
| sales | Y | Y | Y | Y | Y | Y | – |
| customers | Y | Y | Y | Y | – | Y | – |
| barcode | – | – | – | – | – | – | – |
| batch_serial | – | – | – | – | – | – | – |
| returns | Y | Y | Y | Y | Y | Y | – |
| finance | Y | – | – | – | – | Y | – |
| reports | Y | – | – | – | – | Y | – |
| notifications | Y | – | Y | – | – | – | – |
| users | – | – | – | – | – | – | – |
| audit | Y | – | – | – | – | Y | – |
| settings | Y | – | – | – | – | – | – |

### 6.6 Finance Manager

| Module | View | Create | Edit | Delete | Approve | Export | Manage Settings |
|--------|:----:|:------:|:----:|:------:|:-------:|:------:|:---------------:|
| dashboard | Y | – | – | – | – | Y | – |
| products | Y | – | – | – | – | Y | – |
| inventory | Y | – | – | – | – | Y | – |
| warehouses | – | – | – | – | – | – | – |
| transfers | – | – | – | – | – | – | – |
| procurement | Y | – | – | – | – | Y | – |
| suppliers | Y | – | – | – | – | Y | – |
| sales | Y | – | – | – | – | Y | – |
| customers | Y | – | – | – | – | Y | – |
| barcode | – | – | – | – | – | – | – |
| batch_serial | – | – | – | – | – | – | – |
| returns | Y | – | – | – | – | Y | – |
| finance | Y | Y | Y | – | – | Y | – |
| reports | Y | – | – | – | – | Y | – |
| notifications | Y | – | Y | – | – | – | – |
| users | – | – | – | – | – | – | – |
| audit | Y | – | – | – | – | – | – |
| settings | Y | – | – | – | – | – | – |

### 6.7 Operations Manager

| Module | View | Create | Edit | Delete | Approve | Export | Manage Settings |
|--------|:----:|:------:|:----:|:------:|:-------:|:------:|:---------------:|
| dashboard | Y | – | – | – | – | Y | – |
| products | Y | – | Y | – | – | Y | – |
| inventory | Y | Y | Y | – | – | Y | – |
| warehouses | Y | – | Y | – | – | Y | – |
| transfers | Y | Y | Y | – | Y | Y | – |
| procurement | Y | Y | Y | – | Y | Y | – |
| suppliers | Y | – | Y | – | – | Y | – |
| sales | Y | Y | Y | – | Y | Y | – |
| customers | Y | – | Y | – | – | Y | – |
| barcode | Y | Y | – | – | – | Y | – |
| batch_serial | Y | – | Y | – | – | Y | – |
| returns | Y | Y | Y | – | Y | Y | – |
| finance | Y | – | – | – | – | Y | – |
| reports | Y | – | – | – | – | Y | – |
| notifications | Y | – | Y | Y | – | – | – |
| users | – | – | – | – | – | – | – |
| audit | Y | – | – | – | – | Y | – |
| settings | Y | – | – | – | – | – | – |

### 6.8 Auditor (read-only + audit/report export)

| Module | View | Create | Edit | Delete | Approve | Export | Manage Settings |
|--------|:----:|:------:|:----:|:------:|:-------:|:------:|:---------------:|
| dashboard | Y | – | – | – | – | Y | – |
| products | Y | – | – | – | – | Y | – |
| inventory | Y | – | – | – | – | Y | – |
| warehouses | Y | – | – | – | – | Y | – |
| transfers | Y | – | – | – | – | Y | – |
| procurement | Y | – | – | – | – | Y | – |
| suppliers | Y | – | – | – | – | Y | – |
| sales | Y | – | – | – | – | Y | – |
| customers | Y | – | – | – | – | Y | – |
| barcode | Y | – | – | – | – | – | – |
| batch_serial | Y | – | – | – | – | Y | – |
| returns | Y | – | – | – | – | Y | – |
| finance | Y | – | – | – | – | Y | – |
| reports | Y | – | – | – | – | Y | – |
| notifications | Y | – | – | – | – | – | – |
| users | Y | – | – | – | – | Y | – |
| audit | Y | – | – | – | – | Y | – |
| settings | – | – | – | – | – | – | – |

> Auditor has **no** Create/Edit/Delete/Approve/Manage Settings on any operational entity. No Settings access.

### 6.9 Warehouse Staff (restricted operational)

| Module | View | Create | Edit | Delete | Approve | Export | Manage Settings |
|--------|:----:|:------:|:----:|:------:|:-------:|:------:|:---------------:|
| dashboard | Y | – | – | – | – | – | – |
| products | Y | – | – | – | – | – | – |
| inventory | Y | Y | Y | – | – | – | – |
| warehouses | Y | – | – | – | – | – | – |
| transfers | Y | – | Y | – | – | – | – |
| procurement | Y | – | Y | – | – | – | – |
| suppliers | – | – | – | – | – | – | – |
| sales | Y | – | Y | – | – | – | – |
| customers | – | – | – | – | – | – | – |
| barcode | Y | Y | – | – | – | – | – |
| batch_serial | Y | – | Y | – | – | – | – |
| returns | Y | – | Y | – | – | – | – |
| finance | – | – | – | – | – | – | – |
| reports | – | – | – | – | – | – | – |
| notifications | Y | – | Y | – | – | – | – |
| users | – | – | – | – | – | – | – |
| audit | – | – | – | – | – | – | – |
| settings | – | – | – | – | – | – | – |

**Staff Edit semantics**

| Module | Allowed edits |
|--------|----------------|
| transfers | Dispatched → In Transit → Partially Received / Received (not Approve from Requested) |
| sales | Picking → Packed (and scan confirm); not Confirm/Cancel masters |
| procurement | Receive quantities on Ordered/Partial only |
| inventory | Adjustments with reason (Create+Edit), not master delete |
| returns | Receive returned goods after Approved |
| batch_serial | Assign serials/batches during ops |

---

## 7. Enforcement Layers

### 7.1 Sidebar filtering

```
visibleModules = modules.filter(m => can(role, m, 'view'))
```

- Hide entries without `view`.  
- Group labels hide if all children hidden.  
- Super Admin sees full tree including Users & Settings.

### 7.2 Route guards

| Check | Behavior |
|-------|----------|
| Unauthenticated | Redirect `/login` |
| Authenticated but no `view` | Redirect `/app/dashboard` or `/403` page with message |
| Deep link to action route (e.g., `/new`) without `create` | Block with 403 |

Implement a single `<RequirePermission module verb />` wrapper.

### 7.3 Button-level control

| Control | Verb |
|---------|------|
| Primary “Create …” | `create` |
| Row Edit / inline edit | `edit` |
| Delete / bulk delete | `delete` |
| Approve / Reject | `approve` |
| Export CSV | `export` |
| Settings Save / Reset seed | `manage_settings` |

Preferred UX: **hide** unauthorized primary actions; **disable** with tooltip if showing the control teaches the workflow (optional). Never rely on hide alone—also guard the store action.

### 7.4 Approval workflows

| Workflow | Approve verb module | Typical approver roles |
|----------|---------------------|------------------------|
| PO Submitted → Approved / Rejected | `procurement` + `approve` | Procurement Manager, Operations Manager, Super Admin |
| SO Confirm modeled as approve | `sales` + `approve` | Sales Manager, Operations Manager, Super Admin |
| Transfer Requested → Approved | `transfers` + `approve` | Warehouse Manager, Operations Manager, Super Admin |
| Return Requested → Approved | `returns` + `approve` | Sales Manager, Operations Manager, Super Admin |

Staff **cannot** approve; they execute post-approval operational steps via `edit`.

### 7.5 Store-level guards (required)

UI hiding is insufficient. Mutation functions must call:

```
assertPermission(session.role, module, verb)
```

On failure: throw/return error → toast “Not permitted for your role.”

---

## 8. Command Palette & Global Search RBAC

| Feature | Rule |
|---------|------|
| Palette module navigation | Only modules with `view` |
| Palette quick create | Only if `create` |
| Global search entity group | Only if `view` on that module |
| Search result open | Route guard still applies |

---

## 9. Suggested TypeScript Shape (implementation hint)

```ts
type PermissionVerb =
  | 'view' | 'create' | 'edit' | 'delete'
  | 'approve' | 'export' | 'manage_settings';

type ModuleKey =
  | 'dashboard' | 'products' | 'inventory' | 'warehouses' | 'transfers'
  | 'procurement' | 'suppliers' | 'sales' | 'customers' | 'barcode'
  | 'batch_serial' | 'returns' | 'finance' | 'reports' | 'notifications'
  | 'users' | 'audit' | 'settings';

type RolePermissions = Record<ModuleKey, Partial<Record<PermissionVerb, boolean>>>;
```

Encode matrices as `Record<Role, RolePermissions>` mirroring §6.

---

## 10. Acceptance Checklist (RBAC)

- [ ] All 9 demo emails login with `Demo@123` + OTP `123456`  
- [ ] Sidebar matches View column per role  
- [ ] Direct URL to denied module blocked  
- [ ] Auditor cannot mutate PO/SO/Transfer/Products (buttons + store)  
- [ ] Staff cannot open Users/Settings/Audit/Finance/Reports  
- [ ] Approve buttons only for roles with Approve  
- [ ] Export hidden/disabled without Export  
- [ ] Super Admin seed reset available under Settings  
- [ ] Permission denials produce user-visible feedback (no silent failure)

---

## 11. Quick Reference — Who Approves What

| Action | SA | WH Mgr | Inv Mgr | Proc Mgr | Sales Mgr | Fin | Ops Mgr | Auditor | Staff |
|--------|:--:|:------:|:-------:|:--------:|:---------:|:---:|:-------:|:-------:|:-----:|
| Approve PO | Y | – | – | Y | – | – | Y | – | – |
| Approve Transfer | Y | Y | – | – | – | – | Y | – | – |
| Approve SO / Return | Y | – | – | – | Y | – | Y | – | – |
| Manage Users | Y | – | – | – | – | – | – | – | – |
| Manage Settings / Reset | Y | – | – | – | – | – | – | – | – |

---

## 12. Document Control

| Version | Date | Notes |
|---------|------|-------|
| 1.0 | 2026-03-15 | Full role × module × verb matrices + enforcement |
