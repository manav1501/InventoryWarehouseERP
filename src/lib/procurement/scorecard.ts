import type { DomainData } from '@/types'
import { round2 } from '@/lib/money'

export function supplierScorecard(data: DomainData, supplierId: string) {
  const orders = data.purchaseOrders.filter((p) => p.supplierId === supplierId && p.status !== 'cancelled')
  const spend = round2(orders.filter((p) => ['received', 'closed', 'partially_received'].includes(p.status)).reduce((s, p) => s + p.grandTotal, 0))
  const received = orders.filter((p) => ['received', 'closed'].includes(p.status))
  const onTime = received.filter((p) => p.updatedAt <= p.expectedDate || p.status === 'closed').length
  const onTimePct = received.length ? round2((onTime / received.length) * 100) : 100
  const grns = data.goodsReceipts.filter((g) => orders.some((p) => p.id === g.purchaseOrderId))
  const rejects = grns.filter((g) => g.discrepancy === 'damage' || g.discrepancy === 'short').length
  const qualityRejectPct = grns.length ? round2((rejects / grns.length) * 100) : 0
  const openValue = round2(
    orders.filter((p) => ['submitted', 'approved', 'ordered', 'partially_received'].includes(p.status)).reduce((s, p) => s + p.grandTotal, 0),
  )
  const products = data.products.filter((p) => !p.deletedAt && (p.preferredSupplierId === supplierId || p.supplierIds.includes(supplierId)))
  return {
    orderCount: orders.length,
    spend,
    onTimePct,
    qualityRejectPct,
    openValue,
    productCount: products.length,
    products,
    orders: orders.slice().sort((a, b) => b.orderDate.localeCompare(a.orderDate)),
  }
}

export function procurementAnalytics(data: DomainData) {
  const openPos = data.purchaseOrders.filter((p) => ['submitted', 'approved', 'ordered', 'partially_received'].includes(p.status))
  const openValue = round2(openPos.reduce((s, p) => s + p.grandTotal, 0))
  const since = Date.now() - 30 * 86400000
  const receiptsPeriod = data.goodsReceipts.filter((g) => new Date(g.receivedAt).getTime() >= since)
  const receiptQty = round2(receiptsPeriod.reduce((s, g) => s + g.lines.reduce((a, l) => a + l.qty, 0), 0))
  const spendBySupplier = new Map<string, number>()
  for (const po of data.purchaseOrders) {
    if (!['received', 'closed', 'partially_received'].includes(po.status)) continue
    spendBySupplier.set(po.supplierId, round2((spendBySupplier.get(po.supplierId) ?? 0) + po.grandTotal))
  }
  const topSuppliers = [...spendBySupplier.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([supplierId, spend]) => ({ supplierId, spend, name: data.suppliers.find((s) => s.id === supplierId)?.name ?? '—' }))
  return { openPoCount: openPos.length, openValue, receiptQty, receiptCount: receiptsPeriod.length, topSuppliers }
}
