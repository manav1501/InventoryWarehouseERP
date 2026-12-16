import type { DomainData } from '@/types'
import { round2 } from '@/lib/money'

export function customerScorecard(data: DomainData, customerId: string) {
  const orders = data.salesOrders.filter((o) => o.customerId === customerId && o.status !== 'cancelled')
  const fulfilled = orders.filter((o) => ['delivered', 'closed', 'shipped'].includes(o.status))
  const revenue = round2(fulfilled.reduce((s, o) => s + o.grandTotal, 0))
  const orderCount = orders.length
  const aov = orderCount ? round2(revenue / Math.max(fulfilled.length, 1)) : 0
  const invoices = data.invoices.filter((i) => i.kind === 'sales' && i.partyId === customerId && i.status !== 'void')
  const outstanding = round2(invoices.reduce((s, i) => s + Math.max(0, i.total - i.paid), 0))
  const openOrders = orders.filter((o) => !['delivered', 'closed', 'cancelled'].includes(o.status))
  const openValue = round2(openOrders.reduce((s, o) => s + o.grandTotal, 0))
  return {
    orderCount,
    revenue,
    aov,
    outstanding,
    openValue,
    openCount: openOrders.length,
    orders: orders.slice().sort((a, b) => b.orderDate.localeCompare(a.orderDate)),
    invoices,
  }
}

export function salesAnalytics(data: DomainData) {
  const open = data.salesOrders.filter((o) => ['confirmed', 'reserved', 'picking', 'packed', 'shipped'].includes(o.status))
  const openValue = round2(open.reduce((s, o) => s + o.grandTotal, 0))
  const since = Date.now() - 30 * 86400000
  const delivered = data.salesOrders.filter((o) => ['delivered', 'closed'].includes(o.status) && new Date(o.updatedAt).getTime() >= since)
  const revenue30 = round2(delivered.reduce((s, o) => s + o.grandTotal, 0))
  const byCustomer = new Map<string, number>()
  for (const o of data.salesOrders) {
    if (!['delivered', 'closed', 'shipped'].includes(o.status)) continue
    byCustomer.set(o.customerId, round2((byCustomer.get(o.customerId) ?? 0) + o.grandTotal))
  }
  const topCustomers = [...byCustomer.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([customerId, revenue]) => ({
      customerId,
      revenue,
      name: data.customers.find((c) => c.id === customerId)?.name ?? '—',
    }))
  return {
    openCount: open.length,
    openValue,
    revenue30,
    delivered30: delivered.length,
    topCustomers,
  }
}
