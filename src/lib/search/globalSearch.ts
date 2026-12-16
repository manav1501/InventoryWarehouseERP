import { can } from '@/config/permissions'
import type { DomainData, RoleKey } from '@/types'

export interface SearchHit {
  id: string
  label: string
  hint: string
  to: string
  group: string
}

/** Role-aware global search across key master/document entities. */
export function globalSearch(data: DomainData, role: RoleKey, query: string, limit = 24): SearchHit[] {
  const q = query.trim().toLowerCase()
  if (q.length < 2) return []
  const rows: SearchHit[] = []

  const push = (hit: SearchHit, max: number) => {
    if (rows.filter((r) => r.group === hit.group).length >= max) return
    rows.push(hit)
  }

  if (can(role, 'products', 'view')) {
    data.products
      .filter((p) => !p.deletedAt && `${p.sku} ${p.name} ${p.barcode}`.toLowerCase().includes(q))
      .slice(0, 6)
      .forEach((p) => push({ id: p.id, label: p.sku, hint: p.name, to: `/app/products/${p.id}`, group: 'Products' }, 6))
  }
  if (can(role, 'warehouses', 'view')) {
    data.warehouses
      .filter((w) => !w.deletedAt && `${w.code} ${w.name} ${w.city}`.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((w) => push({ id: w.id, label: w.code, hint: w.name, to: `/app/warehouses/${w.id}`, group: 'Warehouses' }, 4))
  }
  if (can(role, 'procurement', 'view')) {
    data.purchaseOrders
      .filter((p) => p.number.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((p) => push({ id: p.id, label: p.number, hint: p.status, to: `/app/procurement/orders/${p.id}`, group: 'Purchase orders' }, 4))
  }
  if (can(role, 'sales', 'view')) {
    data.salesOrders
      .filter((p) => p.number.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((p) => push({ id: p.id, label: p.number, hint: p.status, to: `/app/sales/orders/${p.id}`, group: 'Sales orders' }, 4))
  }
  if (can(role, 'transfers', 'view')) {
    data.transfers
      .filter((t) => t.number.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((t) => push({ id: t.id, label: t.number, hint: t.status, to: `/app/transfers/${t.id}`, group: 'Transfers' }, 4))
  }
  if (can(role, 'customers', 'view')) {
    data.customers
      .filter((p) => !p.deletedAt && `${p.name} ${p.code}`.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((p) => push({ id: p.id, label: p.name, hint: 'Customer', to: `/app/customers/${p.id}`, group: 'Customers' }, 3))
  }
  if (can(role, 'suppliers', 'view')) {
    data.suppliers
      .filter((p) => !p.deletedAt && `${p.name} ${p.code}`.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((p) => push({ id: p.id, label: p.name, hint: 'Supplier', to: `/app/suppliers/${p.id}`, group: 'Suppliers' }, 3))
  }

  return rows.slice(0, limit)
}
