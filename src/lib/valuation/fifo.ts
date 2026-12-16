import { round2 } from '@/lib/money'
import type { DomainData, LedgerEntry, MovementType } from '@/types'

const INBOUND: MovementType[] = [
  'OPENING_BALANCE',
  'PURCHASE_RECEIPT',
  'SALES_RETURN',
  'TRANSFER_IN',
  'CYCLE_COUNT',
]

const OUTBOUND: MovementType[] = [
  'SALES_ISSUE',
  'PURCHASE_RETURN',
  'TRANSFER_OUT',
  'SCRAP',
]

export interface FifoLayer {
  qty: number
  unitCost: number
  at: string
  source: string
}

export interface FifoValuationLine {
  key: string
  productId: string
  sku: string
  name: string
  warehouseId: string
  warehouseName: string
  onHand: number
  unitCost: number
  value: number
  method: 'fifo'
  layers: FifoLayer[]
}

function posQty(entry: LedgerEntry) {
  return Math.abs(entry.qty)
}

function buildLayers(entries: LedgerEntry[], productId: string, warehouseId: string): FifoLayer[] {
  const layers: FifoLayer[] = []
  const sorted = [...entries]
    .filter((e) => e.productId === productId && e.warehouseId === warehouseId)
    .sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime())

  for (const e of sorted) {
    if (INBOUND.includes(e.movementType) && e.qty > 0) {
      layers.push({
        qty: round2(e.qty),
        unitCost: e.unitCost || 0,
        at: e.at,
        source: e.movementType,
      })
      continue
    }
    if (e.movementType === 'ADJUSTMENT' && e.qty > 0) {
      layers.push({
        qty: round2(e.qty),
        unitCost: e.unitCost || 0,
        at: e.at,
        source: 'ADJUSTMENT',
      })
      continue
    }
    const consume =
      OUTBOUND.includes(e.movementType) || (e.movementType === 'ADJUSTMENT' && e.qty < 0)
        ? posQty(e)
        : 0
    if (consume <= 0) continue
    let left = consume
    while (left > 0.0001 && layers.length) {
      const head = layers[0]!
      const take = Math.min(head.qty, left)
      head.qty = round2(head.qty - take)
      left = round2(left - take)
      if (head.qty <= 0.0001) layers.shift()
    }
  }
  return layers.filter((l) => l.qty > 0.0001)
}

export function fifoLines(
  data: DomainData,
  warehouseId?: string,
): { lines: FifoValuationLine[]; total: number } {
  const whFilter = warehouseId && warehouseId !== 'all' ? warehouseId : null
  const productMap = new Map(data.products.map((p) => [p.id, p] as const))
  const whMap = new Map(data.warehouses.map((w) => [w.id, w.name] as const))
  const pairs = new Map<string, { productId: string; warehouseId: string }>()

  data.balances.forEach((b) => {
    if (b.onHand <= 0) return
    if (whFilter && b.warehouseId !== whFilter) return
    pairs.set(`${b.productId}:${b.warehouseId}`, { productId: b.productId, warehouseId: b.warehouseId })
  })

  const lines: FifoValuationLine[] = []
  for (const { productId, warehouseId: wh } of pairs.values()) {
    const product = productMap.get(productId)
    if (!product || product.deletedAt) continue
    const layers = buildLayers(data.ledger, productId, wh)
    const onHand = round2(layers.reduce((s, l) => s + l.qty, 0))
    if (onHand <= 0) continue
    const value = round2(layers.reduce((s, l) => s + l.qty * l.unitCost, 0))
    const unitCost = onHand > 0 ? round2(value / onHand) : 0
    lines.push({
      key: `${productId}:${wh}`,
      productId,
      sku: product.sku,
      name: product.name,
      warehouseId: wh,
      warehouseName: whMap.get(wh) ?? wh,
      onHand,
      unitCost,
      value,
      method: 'fifo',
      layers,
    })
  }

  lines.sort((a, b) => b.value - a.value)
  const total = round2(lines.reduce((s, l) => s + l.value, 0))
  return { lines, total }
}
