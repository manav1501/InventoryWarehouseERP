import { availableOf, round2 } from '@/lib/money'
import { availableQty, scopedBalances, stockValue } from '@/lib/selectors'
import type { DomainData, PoStatus, SoStatus } from '@/types'

export type DashboardRange = '7d' | '30d' | '90d' | 'custom'

export interface DashboardFilters {
  warehouseId: string
  categoryId: string
  range: DashboardRange
  from: string
  to: string
}

const DAY = 86400000

/** Demo “today” aligned with seed narratives. */
export const DASHBOARD_TODAY = new Date('2026-12-15T12:00:00.000Z')

export function rangeBounds(filters: DashboardFilters): { fromMs: number; toMs: number } {
  const to = filters.range === 'custom' && filters.to ? new Date(filters.to) : DASHBOARD_TODAY
  const toMs = to.getTime()
  if (filters.range === 'custom' && filters.from) {
    return { fromMs: new Date(filters.from).getTime(), toMs }
  }
  const days = filters.range === '7d' ? 7 : filters.range === '90d' ? 90 : 30
  return { fromMs: toMs - days * DAY, toMs }
}

function inRange(iso: string, fromMs: number, toMs: number) {
  const t = new Date(iso).getTime()
  return t >= fromMs && t <= toMs + DAY
}

function productInCategory(data: DomainData, productId: string, categoryId: string) {
  if (!categoryId || categoryId === 'all') return true
  return data.products.find((p) => p.id === productId)?.categoryId === categoryId
}

export function filteredBalances(data: DomainData, filters: DashboardFilters) {
  let bals = scopedBalances(data, filters.warehouseId)
  if (filters.categoryId && filters.categoryId !== 'all') {
    const ids = new Set(data.products.filter((p) => p.categoryId === filters.categoryId).map((p) => p.id))
    bals = bals.filter((b) => ids.has(b.productId))
  }
  return bals
}

export function dashboardKpis(data: DomainData, filters: DashboardFilters) {
  const balances = filteredBalances(data, filters)
  const { fromMs, toMs } = rangeBounds(filters)
  const products = data.products.filter((p) => !p.deletedAt && p.status === 'active')
  const scopedProducts = products.filter((p) => productInCategory(data, p.id, filters.categoryId))

  let low = 0
  let out = 0
  for (const p of scopedProducts) {
    const avail = availableQty(
      balances.filter((b) => b.productId === p.id),
      p.id,
    )
    if (avail <= 0) out += 1
    else if (avail <= p.reorderLevel) low += 1
  }

  const warehouses =
    filters.warehouseId && filters.warehouseId !== 'all'
      ? data.warehouses.filter((w) => w.id === filters.warehouseId && !w.deletedAt)
      : data.warehouses.filter((w) => !w.deletedAt)

  const pendingPo = data.purchaseOrders.filter((p) => {
    if (!['draft', 'submitted', 'approved', 'ordered', 'partially_received'].includes(p.status)) return false
    if (filters.warehouseId && filters.warehouseId !== 'all' && p.warehouseId !== filters.warehouseId) return false
    return p.lines.some((l) => productInCategory(data, l.productId, filters.categoryId))
  })

  const pendingSo = data.salesOrders.filter((s) => {
    if (['delivered', 'closed', 'cancelled'].includes(s.status)) return false
    if (filters.warehouseId && filters.warehouseId !== 'all' && s.warehouseId !== filters.warehouseId) return false
    return s.lines.some((l) => productInCategory(data, l.productId, filters.categoryId))
  })

  const cogs = round2(
    data.ledger
      .filter((l) => l.movementType === 'SALES_ISSUE' && inRange(l.at, fromMs, toMs))
      .filter((l) => !filters.warehouseId || filters.warehouseId === 'all' || l.warehouseId === filters.warehouseId)
      .filter((l) => productInCategory(data, l.productId, filters.categoryId))
      .reduce((s, l) => s + Math.abs(l.qty) * (l.unitCost || 0), 0),
  )
  const invValue = stockValue(balances)
  const turnover = invValue > 0 ? round2(cogs / invValue) : 0

  const soInScope = data.salesOrders.filter((s) => {
    if (s.status === 'cancelled') return false
    if (filters.warehouseId && filters.warehouseId !== 'all' && s.warehouseId !== filters.warehouseId) return false
    if (!inRange(s.orderDate, fromMs, toMs) && !inRange(s.updatedAt ?? s.orderDate, fromMs, toMs)) return false
    return s.lines.some((l) => productInCategory(data, l.productId, filters.categoryId))
  })
  const fulfilled = soInScope.filter((s) => ['shipped', 'delivered', 'closed'].includes(s.status)).length
  const fulfillmentRate = soInScope.length ? round2((fulfilled / soInScope.length) * 100) : 100

  const postedCounts = data.cycleCounts.filter((c) => c.status === 'posted')
  const accurate = postedCounts.filter((c) => c.lines.every((l) => l.countedQty == null || Math.abs((l.countedQty ?? 0) - l.systemQty) < 0.001))
  const stockAccuracy = postedCounts.length ? round2((accurate.length / postedCounts.length) * 100) : 98.5

  const capacity = warehouses.reduce((s, w) => s + (w.capacityUnits || 0), 0)
  const onHandUnits = round2(balances.reduce((s, b) => s + b.onHand, 0))
  const utilization = capacity > 0 ? round2((onHandUnits / capacity) * 100) : 0

  return {
    inventoryValue: invValue,
    skuCount: scopedProducts.length,
    warehouseCount: warehouses.length,
    availableStock: round2(balances.reduce((s, b) => s + availableOf(b), 0)),
    lowStock: low,
    outOfStock: out,
    pendingPo: pendingPo.length,
    pendingSo: pendingSo.length,
    turnover,
    fulfillmentRate,
    stockAccuracy,
    utilization,
    cogs,
  }
}

function dayKey(iso: string) {
  return iso.slice(0, 10)
}

export function valueTrend(data: DomainData, filters: DashboardFilters) {
  const { fromMs, toMs } = rangeBounds(filters)
  const days: string[] = []
  for (let t = fromMs; t <= toMs; t += DAY) {
    days.push(new Date(t).toISOString().slice(0, 10))
  }
  // Approximate running inventory value from ledger deltas relative to current balances.
  const current = stockValue(filteredBalances(data, filters))
  const dailyNet = new Map<string, number>()
  data.ledger.forEach((l) => {
    if (!inRange(l.at, fromMs, toMs)) return
    if (filters.warehouseId && filters.warehouseId !== 'all' && l.warehouseId !== filters.warehouseId) return
    if (!productInCategory(data, l.productId, filters.categoryId)) return
    const key = dayKey(l.at)
    const delta = l.qty * (l.unitCost || 0)
    dailyNet.set(key, round2((dailyNet.get(key) ?? 0) + delta))
  })
  // Walk backwards from today so the last point equals current value.
  let cursor = current
  const reversed = [...days].reverse()
  const byDay = new Map<string, number>()
  for (const d of reversed) {
    byDay.set(d, cursor)
    cursor = round2(cursor - (dailyNet.get(d) ?? 0))
  }
  return days.map((d) => ({ date: d.slice(5), value: byDay.get(d) ?? 0 }))
}

export function movementTrend(data: DomainData, filters: DashboardFilters) {
  const { fromMs, toMs } = rangeBounds(filters)
  const map = new Map<string, { in: number; out: number }>()
  data.ledger.forEach((l) => {
    if (!inRange(l.at, fromMs, toMs)) return
    if (filters.warehouseId && filters.warehouseId !== 'all' && l.warehouseId !== filters.warehouseId) return
    if (!productInCategory(data, l.productId, filters.categoryId)) return
    const key = dayKey(l.at).slice(5)
    const cur = map.get(key) ?? { in: 0, out: 0 }
    if (l.qty >= 0) cur.in = round2(cur.in + l.qty)
    else cur.out = round2(cur.out + Math.abs(l.qty))
    map.set(key, cur)
  })
  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, v]) => ({ date, inbound: v.in, outbound: v.out }))
}

export function salesVsPurchases(data: DomainData, filters: DashboardFilters) {
  const { fromMs, toMs } = rangeBounds(filters)
  const map = new Map<string, { sales: number; purchases: number }>()
  data.salesOrders.forEach((s) => {
    if (s.status === 'cancelled') return
    if (!inRange(s.orderDate, fromMs, toMs)) return
    if (filters.warehouseId && filters.warehouseId !== 'all' && s.warehouseId !== filters.warehouseId) return
    if (!s.lines.some((l) => productInCategory(data, l.productId, filters.categoryId))) return
    const key = dayKey(s.orderDate).slice(5)
    const cur = map.get(key) ?? { sales: 0, purchases: 0 }
    cur.sales = round2(cur.sales + s.grandTotal)
    map.set(key, cur)
  })
  data.purchaseOrders.forEach((p) => {
    if (p.status === 'cancelled' || p.status === 'rejected') return
    if (!inRange(p.orderDate, fromMs, toMs)) return
    if (filters.warehouseId && filters.warehouseId !== 'all' && p.warehouseId !== filters.warehouseId) return
    if (!p.lines.some((l) => productInCategory(data, l.productId, filters.categoryId))) return
    const key = dayKey(p.orderDate).slice(5)
    const cur = map.get(key) ?? { sales: 0, purchases: 0 }
    cur.purchases = round2(cur.purchases + p.grandTotal)
    map.set(key, cur)
  })
  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, v]) => ({ date, ...v }))
}

export function warehouseUtilization(data: DomainData, filters: DashboardFilters) {
  const warehouses =
    filters.warehouseId && filters.warehouseId !== 'all'
      ? data.warehouses.filter((w) => w.id === filters.warehouseId)
      : data.warehouses.filter((w) => !w.deletedAt)
  return warehouses.map((w) => {
    const bals = data.balances.filter((b) => {
      if (b.warehouseId !== w.id) return false
      return productInCategory(data, b.productId, filters.categoryId)
    })
    const onHand = round2(bals.reduce((s, b) => s + b.onHand, 0))
    const cap = w.capacityUnits || 1
    return {
      name: w.code,
      onHand,
      capacity: cap,
      utilization: round2((onHand / cap) * 100),
      value: Math.round(stockValue(bals)),
    }
  })
}

export function inventoryByCategory(data: DomainData, filters: DashboardFilters) {
  const bals = filteredBalances(data, filters)
  return data.categories
    .map((c) => {
      const ids = new Set(data.products.filter((p) => p.categoryId === c.id).map((p) => p.id))
      const value = stockValue(bals.filter((b) => ids.has(b.productId)))
      return { name: c.name, value: Math.round(value) }
    })
    .filter((r) => r.value > 0)
    .sort((a, b) => b.value - a.value)
}

export function topSellingProducts(data: DomainData, filters: DashboardFilters, limit = 8) {
  const { fromMs, toMs } = rangeBounds(filters)
  const qty = new Map<string, number>()
  data.ledger.forEach((l) => {
    if (l.movementType !== 'SALES_ISSUE') return
    if (!inRange(l.at, fromMs, toMs)) return
    if (filters.warehouseId && filters.warehouseId !== 'all' && l.warehouseId !== filters.warehouseId) return
    if (!productInCategory(data, l.productId, filters.categoryId)) return
    qty.set(l.productId, round2((qty.get(l.productId) ?? 0) + Math.abs(l.qty)))
  })
  return [...qty.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([productId, sold]) => {
      const p = data.products.find((x) => x.id === productId)
      return { name: p?.sku ?? productId, sold, fullName: p?.name ?? '' }
    })
}

export function lowStockOverview(data: DomainData, filters: DashboardFilters) {
  const balances = filteredBalances(data, filters)
  return data.products
    .filter((p) => !p.deletedAt && p.status === 'active' && productInCategory(data, p.id, filters.categoryId))
    .map((p) => {
      const avail = availableQty(
        balances.filter((b) => b.productId === p.id),
        p.id,
      )
      const suggestQty = Math.max(p.reorderQty || p.reorderLevel - avail, 1)
      return {
        id: p.id,
        sku: p.sku,
        name: p.name,
        available: avail,
        reorder: p.reorderLevel,
        reorderQty: p.reorderQty,
        suggestQty: round2(suggestQty),
      }
    })
    .filter((r) => r.available <= r.reorder)
    .sort((a, b) => a.available - b.available)
    .slice(0, 12)
}

export type AttentionKind = 'po' | 'so' | 'transfer' | 'return' | 'alert'

export interface AttentionItem {
  id: string
  kind: AttentionKind
  title: string
  detail: string
  href: string
  status: string
  at: string
}

/** Approvals + unread alerts that deserve an operator decision on Overview. */
export function attentionQueue(data: DomainData, filters: DashboardFilters, limit = 10): AttentionItem[] {
  const wh = filters.warehouseId
  const items: AttentionItem[] = []

  data.purchaseOrders.forEach((p) => {
    if (p.status !== 'submitted') return
    if (wh && wh !== 'all' && p.warehouseId !== wh) return
    items.push({
      id: p.id,
      kind: 'po',
      title: p.number,
      detail: `PO awaiting approval · ${formatInrLite(p.grandTotal)}`,
      href: `/app/procurement/orders/${p.id}`,
      status: p.status,
      at: p.updatedAt ?? p.createdAt,
    })
  })

  data.salesOrders.forEach((s) => {
    if (s.status !== 'draft') return
    if (wh && wh !== 'all' && s.warehouseId !== wh) return
    items.push({
      id: s.id,
      kind: 'so',
      title: s.number,
      detail: `SO draft ready to confirm · ${formatInrLite(s.grandTotal)}`,
      href: `/app/sales/orders/${s.id}`,
      status: s.status,
      at: s.updatedAt ?? s.orderDate,
    })
  })

  data.transfers.forEach((t) => {
    if (t.status !== 'requested') return
    if (wh && wh !== 'all' && t.fromWarehouseId !== wh && t.toWarehouseId !== wh) return
    items.push({
      id: t.id,
      kind: 'transfer',
      title: t.number,
      detail: 'Transfer requested · approve to release',
      href: `/app/transfers/${t.id}`,
      status: t.status,
      at: t.updatedAt ?? t.requestedAt,
    })
  })

  data.returns.forEach((r) => {
    if (r.status !== 'requested') return
    if (wh && wh !== 'all' && r.warehouseId !== wh) return
    items.push({
      id: r.id,
      kind: 'return',
      title: r.number,
      detail: `${r.kind === 'customer' ? 'Customer' : 'Supplier'} RMA awaiting decision`,
      href: `/app/returns/${r.id}`,
      status: r.status,
      at: r.createdAt,
    })
  })

  data.notifications
    .filter((n) => !n.read)
    .slice(0, 8)
    .forEach((n) => {
      items.push({
        id: n.id,
        kind: 'alert',
        title: n.title,
        detail: n.body,
        href: n.href || '/app/notifications',
        status: n.kind ?? 'system',
        at: n.createdAt,
      })
    })

  return items
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
    .slice(0, limit)
}

function formatInrLite(value: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value || 0)
}

function statusBreakdown<T extends string>(items: { status: T }[], labels: T[]) {
  return labels.map((status) => ({
    status: status.replaceAll('_', ' '),
    count: items.filter((i) => i.status === status).length,
  }))
}

export function poStatusBreakdown(data: DomainData, filters: DashboardFilters) {
  const rows = data.purchaseOrders.filter((p) => {
    if (filters.warehouseId && filters.warehouseId !== 'all' && p.warehouseId !== filters.warehouseId) return false
    return p.lines.some((l) => productInCategory(data, l.productId, filters.categoryId))
  })
  const statuses: PoStatus[] = [
    'draft',
    'submitted',
    'approved',
    'ordered',
    'partially_received',
    'received',
    'closed',
    'rejected',
    'cancelled',
  ]
  return statusBreakdown(rows, statuses).filter((r) => r.count > 0)
}

export function soStatusBreakdown(data: DomainData, filters: DashboardFilters) {
  const rows = data.salesOrders.filter((s) => {
    if (filters.warehouseId && filters.warehouseId !== 'all' && s.warehouseId !== filters.warehouseId) return false
    return s.lines.some((l) => productInCategory(data, l.productId, filters.categoryId))
  })
  const statuses: SoStatus[] = [
    'draft',
    'confirmed',
    'reserved',
    'picking',
    'packed',
    'shipped',
    'delivered',
    'closed',
    'cancelled',
  ]
  return statusBreakdown(rows, statuses).filter((r) => r.count > 0)
}
