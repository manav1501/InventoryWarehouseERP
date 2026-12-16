import { describe, expect, it } from 'vitest'
import {
  ROLE_FOCUS,
  ROLE_HOME,
  ROLE_LABEL,
  ROLE_OWNS,
  can,
  canAll,
  canAny,
  PERMISSIONS,
  quickActionsFor,
} from '@/config/permissions'
import { visibleNavFor } from '@/config/navigation'
import type { RoleKey } from '@/types'

const roles = Object.keys(ROLE_LABEL) as RoleKey[]

describe('Phase H RBAC — role-specific access', () => {
  it('covers all nine roles with focus, home, and owns metadata', () => {
    expect(roles).toHaveLength(9)
    roles.forEach((role) => {
      expect(PERMISSIONS[role]).toBeTruthy()
      expect(ROLE_FOCUS[role].length).toBeGreaterThan(20)
      expect(ROLE_HOME[role].startsWith('/app')).toBe(true)
      expect(ROLE_OWNS[role].length).toBeGreaterThan(0)
      expect(visibleNavFor(role).length).toBeGreaterThan(0)
      expect(quickActionsFor(role).length).toBeGreaterThan(0)
    })
  })

  it('gives Super Admin exclusive users write + settings manage', () => {
    expect(can('admin', 'settings', 'manage_settings')).toBe(true)
    expect(can('admin', 'users', 'create')).toBe(true)
    expect(can('admin', 'finance', 'edit')).toBe(true)
    roles
      .filter((r) => r !== 'admin')
      .forEach((role) => {
        expect(can(role, 'settings', 'manage_settings')).toBe(false)
        expect(can(role, 'users', 'create')).toBe(false)
      })
  })

  it('keeps Auditor read-only without create/approve/manage_settings', () => {
    expect(can('auditor', 'products', 'view')).toBe(true)
    expect(can('auditor', 'products', 'create')).toBe(false)
    expect(can('auditor', 'procurement', 'approve')).toBe(false)
    expect(can('auditor', 'settings', 'manage_settings')).toBe(false)
    expect(can('auditor', 'settings', 'view')).toBe(false)
    expect(can('auditor', 'reports', 'export')).toBe(true)
    expect(can('auditor', 'audit', 'view')).toBe(true)
    expect(can('auditor', 'audit', 'export')).toBe(true)
    expect(can('auditor', 'users', 'view')).toBe(true)
    expect(can('auditor', 'finance', 'edit')).toBe(false)
    expect(can('auditor', 'notifications', 'edit')).toBe(false)
  })

  it('differentiates Finance Manager from Auditor', () => {
    expect(can('finance_manager', 'finance', 'edit')).toBe(true)
    expect(can('finance_manager', 'finance', 'create')).toBe(true)
    expect(can('finance_manager', 'users', 'view')).toBe(false)
    expect(can('finance_manager', 'audit', 'export')).toBe(false)
    expect(can('finance_manager', 'warehouses', 'view')).toBe(false)
    expect(can('finance_manager', 'barcode', 'view')).toBe(false)
    expect(can('finance_manager', 'settings', 'view')).toBe(true)

    expect(can('auditor', 'finance', 'edit')).toBe(false)
    expect(can('auditor', 'users', 'view')).toBe(true)
    expect(can('auditor', 'audit', 'export')).toBe(true)
    expect(can('auditor', 'warehouses', 'view')).toBe(true)
  })

  it('restricts Warehouse Staff from users, settings, finance, and reports', () => {
    expect(can('warehouse_staff', 'inventory', 'view')).toBe(true)
    expect(can('warehouse_staff', 'inventory', 'create')).toBe(true)
    expect(can('warehouse_staff', 'barcode', 'create')).toBe(true)
    expect(can('warehouse_staff', 'users', 'view')).toBe(false)
    expect(can('warehouse_staff', 'settings', 'view')).toBe(false)
    expect(can('warehouse_staff', 'finance', 'view')).toBe(false)
    expect(can('warehouse_staff', 'reports', 'view')).toBe(false)
    expect(can('warehouse_staff', 'transfers', 'create')).toBe(false)
    expect(can('warehouse_staff', 'transfers', 'approve')).toBe(false)
    expect(visibleNavFor('warehouse_staff').some((n) => n.module === 'settings')).toBe(false)
    expect(visibleNavFor('warehouse_staff').some((n) => n.module === 'users')).toBe(false)
    expect(visibleNavFor('warehouse_staff').some((n) => n.module === 'finance')).toBe(false)
  })

  it('keeps specialist owners distinct — Procurement vs Sales', () => {
    expect(can('procurement_manager', 'procurement', 'approve')).toBe(true)
    expect(can('procurement_manager', 'suppliers', 'create')).toBe(true)
    expect(can('procurement_manager', 'sales', 'view')).toBe(false)
    expect(can('procurement_manager', 'customers', 'view')).toBe(false)
    expect(can('procurement_manager', 'returns', 'view')).toBe(false)
    expect(can('procurement_manager', 'barcode', 'view')).toBe(false)

    expect(can('sales_manager', 'sales', 'approve')).toBe(true)
    expect(can('sales_manager', 'customers', 'create')).toBe(true)
    expect(can('sales_manager', 'returns', 'approve')).toBe(true)
    expect(can('sales_manager', 'procurement', 'view')).toBe(false)
    expect(can('sales_manager', 'suppliers', 'view')).toBe(false)
    expect(can('sales_manager', 'warehouses', 'view')).toBe(false)
  })

  it('keeps Warehouse Manager vs Inventory Manager distinct on approve and catalog', () => {
    expect(can('warehouse_manager', 'transfers', 'approve')).toBe(true)
    expect(can('warehouse_manager', 'warehouses', 'create')).toBe(true)
    expect(can('warehouse_manager', 'products', 'create')).toBe(false)

    expect(can('inventory_manager', 'transfers', 'approve')).toBe(false)
    expect(can('inventory_manager', 'products', 'create')).toBe(true)
    expect(can('inventory_manager', 'batch_serial', 'delete')).toBe(true)
    expect(can('inventory_manager', 'customers', 'view')).toBe(false)
  })

  it('limits Operations Manager to workflows — not master-data create', () => {
    expect(can('operations_manager', 'transfers', 'approve')).toBe(true)
    expect(can('operations_manager', 'procurement', 'approve')).toBe(true)
    expect(can('operations_manager', 'sales', 'approve')).toBe(true)
    expect(can('operations_manager', 'products', 'create')).toBe(false)
    expect(can('operations_manager', 'suppliers', 'create')).toBe(false)
    expect(can('operations_manager', 'customers', 'create')).toBe(false)
    expect(can('operations_manager', 'warehouses', 'create')).toBe(false)
    expect(can('operations_manager', 'users', 'view')).toBe(false)
  })

  it('ensures no two roles share an identical permission fingerprint', () => {
    const fingerprints = roles.map((role) =>
      JSON.stringify(
        Object.fromEntries(
          Object.entries(PERMISSIONS[role]).map(([mod, verbs]) => [mod, Object.keys(verbs).sort()]),
        ),
      ),
    )
    expect(new Set(fingerprints).size).toBe(roles.length)
  })

  it('supports canAny / canAll helpers', () => {
    expect(canAny('sales_manager', 'sales', ['view', 'create'])).toBe(true)
    expect(canAll('sales_manager', 'sales', ['view', 'create'])).toBe(true)
    expect(canAll('auditor', 'sales', ['view', 'create'])).toBe(false)
  })
})
