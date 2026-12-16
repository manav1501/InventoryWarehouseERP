import type { Balance, Batch, DomainData, Product, Transfer } from '@/types'
import { availableOf, round2 } from '@/lib/money'
import { availableQty, stockValue } from '@/lib/selectors'

export type StockHealth = 'ok' | 'low' | 'out'

export function inTransitQty(transfers: Transfer[], productId?: string, warehouseId?: string) {
  return round2(
    transfers
      .filter((t) => ['in_transit', 'partially_received', 'approved'].includes(t.status))
      .filter((t) => !warehouseId || t.fromWarehouseId === warehouseId || t.toWarehouseId === warehouseId)
      .flatMap((t) => t.lines)
      .filter((l) => !productId || l.productId === productId)
      .reduce((sum, l) => sum + Math.max(0, l.inTransitQty || l.qty - l.receivedQty), 0),
  )
}

export function stockHealth(product: Product, balances: Balance[]): StockHealth {
  const available = availableQty(balances, product.id)
  if (available <= 0) return 'out'
  if (available <= product.reorderLevel) return 'low'
  return 'ok'
}

export function positionHealth(product: Product | undefined, balance: Balance, inTransit: number): StockHealth {
  const available = availableOf(balance)
  if (available <= 0 && balance.onHand <= 0 && inTransit <= 0) return 'out'
  if (product && available <= product.reorderLevel) return 'low'
  if (available <= 0) return 'out'
  return 'ok'
}

export function inventoryKpis(data: DomainData, balances: Balance[]) {
  const products = data.products.filter((p) => !p.deletedAt)
  let low = 0
  let out = 0
  for (const product of products) {
    const health = stockHealth(
      product,
      balances.filter((b) => b.productId === product.id),
    )
    if (health === 'low') low += 1
    if (health === 'out') out += 1
  }
  return {
    onHandValue: stockValue(balances),
    availableUnits: round2(balances.reduce((s, b) => s + availableOf(b), 0)),
    reservedUnits: round2(balances.reduce((s, b) => s + b.reserved, 0)),
    damagedUnits: round2(balances.reduce((s, b) => s + b.damaged, 0)),
    quarantinedUnits: round2(balances.reduce((s, b) => s + b.quarantined, 0)),
    inTransitUnits: inTransitQty(data.transfers),
    lowCount: low,
    outCount: out,
  }
}

export type AgingBucket = '0-30' | '31-60' | '61-90' | '90+'

export function agingBucket(days: number): AgingBucket {
  if (days <= 30) return '0-30'
  if (days <= 60) return '31-60'
  if (days <= 90) return '61-90'
  return '90+'
}

export function inventoryAgingRows(data: DomainData, warehouseId?: string) {
  const now = Date.now()
  const lastMove = new Map<string, string>()
  for (const entry of data.ledger) {
    if (warehouseId && warehouseId !== 'all' && entry.warehouseId !== warehouseId) continue
    const key = `${entry.productId}|${entry.warehouseId}`
    const prev = lastMove.get(key)
    if (!prev || entry.at > prev) lastMove.set(key, entry.at)
  }

  const byProductWh = new Map<string, Balance[]>()
  for (const b of data.balances) {
    if (warehouseId && warehouseId !== 'all' && b.warehouseId !== warehouseId) continue
    if (b.onHand <= 0) continue
    const key = `${b.productId}|${b.warehouseId}`
    const list = byProductWh.get(key) ?? []
    list.push(b)
    byProductWh.set(key, list)
  }

  return [...byProductWh.entries()].map(([key, bals]) => {
    const [productId, whId] = key.split('|') as [string, string]
    const onHand = round2(bals.reduce((s, b) => s + b.onHand, 0))
    const value = round2(bals.reduce((s, b) => s + b.onHand * b.unitCost, 0))
    const at = lastMove.get(key)
    const parsed = at ? new Date(at).getTime() : NaN
    const days = Number.isFinite(parsed) ? Math.max(0, Math.floor((now - parsed) / 86400000)) : 0
    return {
      id: key,
      productId,
      warehouseId: whId,
      onHand,
      value,
      lastMovementAt: at ?? new Date(now).toISOString(),
      days,
      bucket: agingBucket(days),
    }
  })
}

export function batchHint(batches: Batch[], productId: string, batchId: string | null) {
  if (!batchId) return null
  return batches.find((b) => b.id === batchId && b.productId === productId) ?? null
}

export function discrepancyRows(data: DomainData) {
  return data.cycleCounts
    .filter((c) => c.status === 'posted')
    .flatMap((c) =>
      c.lines
        .filter((l) => l.countedQty != null && round2(l.countedQty - l.systemQty) !== 0)
        .map((l) => ({
          id: `${c.id}-${l.id}`,
          countId: c.id,
          countNumber: c.number,
          warehouseId: c.warehouseId,
          productId: l.productId,
          locationId: l.locationId,
          systemQty: l.systemQty,
          countedQty: l.countedQty as number,
          variance: round2((l.countedQty as number) - l.systemQty),
          postedAt: c.postedAt,
        })),
    )
}
