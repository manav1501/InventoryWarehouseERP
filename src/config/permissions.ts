import type { ModuleKey, PermissionVerb, RoleKey } from '@/types'

const VERBS: PermissionVerb[] = [
  'view',
  'create',
  'edit',
  'delete',
  'approve',
  'export',
  'manage_settings',
]

const MODULES: ModuleKey[] = [
  'dashboard',
  'products',
  'inventory',
  'warehouses',
  'transfers',
  'procurement',
  'suppliers',
  'sales',
  'customers',
  'barcode',
  'batch_serial',
  'returns',
  'finance',
  'reports',
  'notifications',
  'users',
  'audit',
  'settings',
]

/** 7 flags: view, create, edit, delete, approve, export, manage_settings */
function row(pattern: string): Partial<Record<PermissionVerb, boolean>> {
  const out: Partial<Record<PermissionVerb, boolean>> = {}
  VERBS.forEach((verb, i) => {
    if (pattern[i] === 'Y') out[verb] = true
  })
  return out
}

function matrix(patterns: string[]): Record<ModuleKey, Partial<Record<PermissionVerb, boolean>>> {
  const out = {} as Record<ModuleKey, Partial<Record<PermissionVerb, boolean>>>
  MODULES.forEach((mod, i) => {
    out[mod] = row(patterns[i] ?? '-------')
  })
  return out
}

/**
 * Role × module × verb matrix — each role is intentionally distinct.
 * Order matches MODULES. Docs: docs/05-user-roles-and-permissions.md
 */
export const PERMISSIONS: Record<RoleKey, Record<ModuleKey, Partial<Record<PermissionVerb, boolean>>>> = {
  /** God mode: users + settings manage + full ops */
  admin: matrix([
    'Y----Y-',
    'YYYY-Y-',
    'YYYY-Y-',
    'YYYY-Y-',
    'YYYYYY-',
    'YYYYYY-',
    'YYYY-Y-',
    'YYYYYY-',
    'YYYY-Y-',
    'YYY--Y-',
    'YYYY-Y-',
    'YYYYYY-',
    'YYY--Y-',
    'Y----Y-',
    'Y-YY---',
    'YYYY-Y-',
    'Y----Y-',
    'Y-----Y',
  ]),
  /** Owns warehouses, transfers (approve), floor barcode / receive */
  warehouse_manager: matrix([
    'Y----Y-',
    'Y----Y-',
    'YYY--Y-',
    'YYYY-Y-',
    'YYYYYY-',
    'Y-Y--Y-',
    'Y------',
    'Y-Y--Y-',
    'Y------',
    'YY---Y-',
    'YYY--Y-',
    'Y-Y--Y-',
    'Y------',
    'Y----Y-',
    'Y-Y----',
    '-------',
    'Y----Y-',
    'Y------',
  ]),
  /** Owns catalog, adjustments, batch/serial — no transfer approve */
  inventory_manager: matrix([
    'Y----Y-',
    'YYYY-Y-',
    'YYY--Y-',
    'Y----Y-',
    'YYY--Y-',
    'Y----Y-',
    'Y------',
    'Y------',
    '-------',
    'YY---Y-',
    'YYYY-Y-',
    'Y-Y--Y-',
    'Y----Y-',
    'Y----Y-',
    'Y-Y----',
    '-------',
    'Y----Y-',
    'Y------',
  ]),
  /** Owns POs + suppliers — no sales/customers/returns/barcode ops */
  procurement_manager: matrix([
    'Y----Y-',
    'Y----Y-',
    'Y----Y-',
    'Y------',
    'Y------',
    'YYYYYY-',
    'YYYY-Y-',
    '-------',
    '-------',
    '-------',
    '-------',
    '-------',
    'Y----Y-',
    'Y----Y-',
    'Y-Y----',
    '-------',
    'Y----Y-',
    'Y------',
  ]),
  /** Owns SOs + customers + returns — no procurement/warehouse masters */
  sales_manager: matrix([
    'Y----Y-',
    'Y----Y-',
    'Y----Y-',
    '-------',
    '-------',
    '-------',
    '-------',
    'YYYYYY-',
    'YYYY-Y-',
    '-------',
    '-------',
    'YYYYYY-',
    'Y----Y-',
    'Y----Y-',
    'Y-Y----',
    '-------',
    'Y----Y-',
    'Y------',
  ]),
  /**
   * Owns AR/AP finance + reports. Payments via finance create/edit.
   * Distinct from Auditor: no users, no audit export, can post payments.
   */
  finance_manager: matrix([
    'Y----Y-',
    'Y----Y-',
    'Y----Y-',
    '-------',
    '-------',
    'Y----Y-',
    'Y----Y-',
    'Y----Y-',
    'Y----Y-',
    '-------',
    '-------',
    'Y----Y-',
    'YYY--Y-',
    'Y----Y-',
    'Y-Y----',
    '-------',
    'Y------',
    'Y------',
  ]),
  /**
   * Cross-functional workflow orchestrator: create/approve docs.
   * Does NOT own master data create/delete (specialists do).
   */
  operations_manager: matrix([
    'Y----Y-',
    'Y-Y--Y-',
    'YYY--Y-',
    'Y-Y--Y-',
    'YYY-YY-',
    'YYY-YY-',
    'Y-Y--Y-',
    'YYY-YY-',
    'Y-Y--Y-',
    'YY---Y-',
    'Y-Y--Y-',
    'YYY-YY-',
    'Y----Y-',
    'Y----Y-',
    'Y-YY---',
    '-------',
    'Y----Y-',
    'Y------',
  ]),
  /**
   * Compliance read-only + export. Distinct from Finance:
   * users access-review, audit export primary, no finance mutations, no settings.
   */
  auditor: matrix([
    'Y----Y-',
    'Y----Y-',
    'Y----Y-',
    'Y----Y-',
    'Y----Y-',
    'Y----Y-',
    'Y----Y-',
    'Y----Y-',
    'Y----Y-',
    'Y------',
    'Y----Y-',
    'Y----Y-',
    'Y----Y-',
    'Y----Y-',
    'Y------',
    'Y----Y-',
    'Y----Y-',
    '-------',
  ]),
  /** Floor execute-only: scan, pick, receive, adjust — no masters/finance/reports */
  warehouse_staff: matrix([
    'Y------',
    'Y------',
    'YYY----',
    'Y------',
    'Y-Y----',
    'Y-Y----',
    '-------',
    'Y-Y----',
    '-------',
    'YY-----',
    'Y-Y----',
    'Y-Y----',
    '-------',
    '-------',
    'Y-Y----',
    '-------',
    '-------',
    '-------',
  ]),
}

export function can(role: RoleKey | null | undefined, module: ModuleKey, verb: PermissionVerb) {
  if (!role) return false
  return Boolean(PERMISSIONS[role]?.[module]?.[verb])
}

/** Alias used by docs / PermissionGate call sites. */
export const hasPermission = can

export function canAny(role: RoleKey | null | undefined, module: ModuleKey, verbs: PermissionVerb[]) {
  return verbs.some((verb) => can(role, module, verb))
}

export function canAll(role: RoleKey | null | undefined, module: ModuleKey, verbs: PermissionVerb[]) {
  return verbs.every((verb) => can(role, module, verb))
}

export const ROLE_LABEL: Record<RoleKey, string> = {
  admin: 'Super Admin',
  warehouse_manager: 'Warehouse Manager',
  inventory_manager: 'Inventory Manager',
  procurement_manager: 'Procurement Manager',
  sales_manager: 'Sales Manager',
  finance_manager: 'Finance Manager',
  operations_manager: 'Operations Manager',
  auditor: 'Auditor',
  warehouse_staff: 'Warehouse Staff',
}

/** One-line charter — what this role is for (not shared across roles). */
export const ROLE_FOCUS: Record<RoleKey, string> = {
  admin: 'Full control: users, settings, seed, and every operational module.',
  warehouse_manager: 'Warehouse masters, transfer approve, receiving and floor barcode.',
  inventory_manager: 'SKU catalog, stock adjustments, batch/serial — no transfer approve.',
  procurement_manager: 'Suppliers and purchase orders only — no sales or returns.',
  sales_manager: 'Customers, sales orders, and returns — no procurement or warehouses.',
  finance_manager: 'Invoices, payments, valuation and reports — no warehouse floor ops.',
  operations_manager: 'Cross-module workflow create/approve — specialists own master data.',
  auditor: 'Read-only compliance: audit export, user access review — no mutations.',
  warehouse_staff: 'Execute pick/pack/receive/scan at assigned warehouses only.',
}

/** Primary modules this role “owns” (for Roles UI + dashboard). */
export const ROLE_OWNS: Record<RoleKey, ModuleKey[]> = {
  admin: ['users', 'settings', 'dashboard'],
  warehouse_manager: ['warehouses', 'transfers', 'barcode'],
  inventory_manager: ['products', 'inventory', 'batch_serial'],
  procurement_manager: ['procurement', 'suppliers'],
  sales_manager: ['sales', 'customers', 'returns'],
  finance_manager: ['finance', 'reports'],
  operations_manager: ['transfers', 'procurement', 'sales', 'returns'],
  auditor: ['audit', 'reports', 'users'],
  warehouse_staff: ['inventory', 'barcode', 'transfers'],
}

/** Suggested home path after login for role-first UX. */
export const ROLE_HOME: Record<RoleKey, string> = {
  admin: '/app',
  warehouse_manager: '/app/warehouses',
  inventory_manager: '/app/products',
  procurement_manager: '/app/procurement/orders',
  sales_manager: '/app/sales/orders',
  finance_manager: '/app/finance',
  operations_manager: '/app',
  auditor: '/app/audit',
  warehouse_staff: '/app/barcode',
}

export type RoleQuickAction = { label: string; to: string; module: ModuleKey; verb: PermissionVerb }

/** Dashboard / overview CTAs — only shown when the role has the verb. */
export const ROLE_QUICK_ACTIONS: Record<RoleKey, RoleQuickAction[]> = {
  admin: [
    { label: 'Invite user', to: '/app/users/invite', module: 'users', verb: 'create' },
    { label: 'Settings', to: '/app/settings', module: 'settings', verb: 'manage_settings' },
    { label: 'New PO', to: '/app/procurement/orders/new', module: 'procurement', verb: 'create' },
    { label: 'New SO', to: '/app/sales/orders/new', module: 'sales', verb: 'create' },
  ],
  warehouse_manager: [
    { label: 'New transfer', to: '/app/transfers/new', module: 'transfers', verb: 'create' },
    { label: 'Warehouses', to: '/app/warehouses', module: 'warehouses', verb: 'view' },
    { label: 'Scan barcode', to: '/app/barcode', module: 'barcode', verb: 'create' },
    { label: 'Receipts', to: '/app/procurement/receipts', module: 'procurement', verb: 'edit' },
  ],
  inventory_manager: [
    { label: 'New SKU', to: '/app/products/new', module: 'products', verb: 'create' },
    { label: 'Adjust stock', to: '/app/inventory/adjustments/new', module: 'inventory', verb: 'create' },
    { label: 'Batches', to: '/app/batches', module: 'batch_serial', verb: 'view' },
    { label: 'Request transfer', to: '/app/transfers/new', module: 'transfers', verb: 'create' },
  ],
  procurement_manager: [
    { label: 'New PO', to: '/app/procurement/orders/new', module: 'procurement', verb: 'create' },
    { label: 'Requisitions', to: '/app/procurement/requisitions', module: 'procurement', verb: 'view' },
    { label: 'Suppliers', to: '/app/suppliers', module: 'suppliers', verb: 'view' },
    { label: 'Add supplier', to: '/app/suppliers/new', module: 'suppliers', verb: 'create' },
  ],
  sales_manager: [
    { label: 'New SO', to: '/app/sales/orders/new', module: 'sales', verb: 'create' },
    { label: 'Customers', to: '/app/customers', module: 'customers', verb: 'view' },
    { label: 'Returns', to: '/app/returns', module: 'returns', verb: 'view' },
    { label: 'Shipments', to: '/app/sales/shipments', module: 'sales', verb: 'view' },
  ],
  finance_manager: [
    { label: 'Invoices', to: '/app/finance/invoices', module: 'finance', verb: 'view' },
    { label: 'Payments', to: '/app/finance/payments', module: 'finance', verb: 'view' },
    { label: 'Aging', to: '/app/finance/aging', module: 'finance', verb: 'view' },
    { label: 'Reports', to: '/app/reports', module: 'reports', verb: 'view' },
  ],
  operations_manager: [
    { label: 'New PO', to: '/app/procurement/orders/new', module: 'procurement', verb: 'create' },
    { label: 'New SO', to: '/app/sales/orders/new', module: 'sales', verb: 'create' },
    { label: 'Transfer', to: '/app/transfers/new', module: 'transfers', verb: 'create' },
    { label: 'Returns', to: '/app/returns/new', module: 'returns', verb: 'create' },
  ],
  auditor: [
    { label: 'Audit log', to: '/app/audit', module: 'audit', verb: 'view' },
    { label: 'Reports', to: '/app/reports', module: 'reports', verb: 'export' },
    { label: 'Users review', to: '/app/users', module: 'users', verb: 'view' },
    { label: 'Finance browse', to: '/app/finance', module: 'finance', verb: 'view' },
  ],
  warehouse_staff: [
    { label: 'Scan', to: '/app/barcode', module: 'barcode', verb: 'create' },
    { label: 'Adjust', to: '/app/inventory/adjustments/new', module: 'inventory', verb: 'create' },
    { label: 'Transfers', to: '/app/transfers', module: 'transfers', verb: 'edit' },
    { label: 'Shipments', to: '/app/sales/shipments', module: 'sales', verb: 'edit' },
  ],
}

export function quickActionsFor(role: RoleKey | null | undefined): RoleQuickAction[] {
  if (!role) return []
  return (ROLE_QUICK_ACTIONS[role] ?? []).filter((a) => can(role, a.module, a.verb))
}

export const MODULES_LIST = MODULES
export const VERBS_LIST = VERBS

export const MODULE_LABEL: Record<ModuleKey, string> = {
  dashboard: 'Dashboard',
  products: 'Products',
  inventory: 'Inventory',
  warehouses: 'Warehouses',
  transfers: 'Transfers',
  procurement: 'Procurement',
  suppliers: 'Suppliers',
  sales: 'Sales',
  customers: 'Customers',
  barcode: 'Barcode',
  batch_serial: 'Batch & Serial',
  returns: 'Returns',
  finance: 'Finance',
  reports: 'Reports',
  notifications: 'Notifications',
  users: 'Users',
  audit: 'Audit',
  settings: 'Settings',
}
