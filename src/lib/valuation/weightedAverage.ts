import { round2 } from '@/lib/money'
import type { Balance, DomainData, Product } from '@/types'

export interface ValuationLine {
  key: string
  productId: string
  sku: string
  name: string
  warehouseId: string
  warehouseName: string
  onHand: number
  unitCost: number
  value: number
  method: 'wac'
}

export function weightedAverageLines(
  data: DomainData,
  balances: Balance[],
): { lines: ValuationLine[]; total: number } {
  const productMap = new Map(data.products.map((p) => [p.id, p] as const))
  const whMap = new Map(data.warehouses.map((w) => [w.id, w.name] as const))
  const lines: ValuationLine[] = []

  balances
    .filter((b) => b.onHand > 0)
    .forEach((b) => {
      const product = productMap.get(b.productId) as Product | undefined
      if (!product || product.deletedAt) return
      const value = round2(b.onHand * b.unitCost)
      lines.push({
        key: `${b.productId}:${b.warehouseId}:${b.locationId}`,
        productId: b.productId,
        sku: product.sku,
        name: product.name,
        warehouseId: b.warehouseId,
        warehouseName: whMap.get(b.warehouseId) ?? b.warehouseId,
        onHand: b.onHand,
        unitCost: b.unitCost,
        value,
        method: 'wac',
      })
    })

  lines.sort((a, b) => b.value - a.value)
  const total = round2(lines.reduce((s, l) => s + l.value, 0))
  return { lines, total }
}
