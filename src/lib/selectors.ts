import type { Balance, DomainData, Product } from '@/types'
import { availableOf, round2 } from '@/lib/money'

export function scopedBalances(data: DomainData, warehouseId: string) {
  if (!warehouseId || warehouseId === 'all') return data.balances
  return data.balances.filter((b) => b.warehouseId === warehouseId)
}

export function onHandOf(balances: Balance[], productId?: string) {
  return round2(
    balances.filter((b) => !productId || b.productId === productId).reduce((sum, b) => sum + b.onHand, 0),
  )
}

export function availableQty(balances: Balance[], productId?: string) {
  return round2(
    balances
      .filter((b) => !productId || b.productId === productId)
      .reduce((sum, b) => sum + availableOf(b), 0),
  )
}

export function stockValue(balances: Balance[]) {
  return round2(balances.reduce((sum, b) => sum + b.onHand * b.unitCost, 0))
}

export function availableValue(balances: Balance[]) {
  return round2(balances.reduce((sum, b) => sum + availableOf(b) * b.unitCost, 0))
}

export function isLow(product: Product, balances: Balance[]) {
  return availableQty(balances, product.id) <= product.reorderLevel
}

export function nameOf<T extends { id: string; name: string }>(rows: T[], id: string) {
  return rows.find((r) => r.id === id)?.name ?? '—'
}
