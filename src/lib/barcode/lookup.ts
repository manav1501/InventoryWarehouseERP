import { availableOf, round2 } from '@/lib/money'
import { availableQty } from '@/lib/selectors'
import type { DomainData, Location, Product } from '@/types'

export type ScanMode = 'lookup' | 'receive' | 'pick' | 'transfer' | 'adjust'

export type LookupHit =
  | {
      kind: 'product'
      code: string
      product: Product
      onHand: number
      available: number
      warehouseBreakdown: { warehouseId: string; onHand: number; available: number }[]
    }
  | {
      kind: 'location'
      code: string
      location: Location
      stockLines: { productId: string; onHand: number; available: number }[]
    }
  | { kind: 'unknown'; code: string }

export function lookupCode(data: DomainData, raw: string, warehouseId?: string): LookupHit {
  const code = raw.trim()
  if (!code) return { kind: 'unknown', code: '' }

  const product = data.products.find(
    (p) =>
      !p.deletedAt &&
      (p.barcode === code || p.sku.toLowerCase() === code.toLowerCase() || p.qrPayload === code),
  )
  if (product) {
    const bals = data.balances.filter((b) => {
      if (b.productId !== product.id) return false
      if (warehouseId && warehouseId !== 'all' && b.warehouseId !== warehouseId) return false
      return true
    })
    const byWh = new Map<string, { onHand: number; available: number }>()
    bals.forEach((b) => {
      const cur = byWh.get(b.warehouseId) ?? { onHand: 0, available: 0 }
      cur.onHand = round2(cur.onHand + b.onHand)
      cur.available = round2(cur.available + availableOf(b))
      byWh.set(b.warehouseId, cur)
    })
    return {
      kind: 'product',
      code,
      product,
      onHand: round2(bals.reduce((s, b) => s + b.onHand, 0)),
      available: availableQty(bals, product.id),
      warehouseBreakdown: [...byWh.entries()].map(([warehouseId, v]) => ({ warehouseId, ...v })),
    }
  }

  const location = data.locations.find((l) => l.code.toLowerCase() === code.toLowerCase())
  if (location) {
    const stockLines = data.balances
      .filter((b) => b.locationId === location.id && b.onHand > 0)
      .map((b) => ({
        productId: b.productId,
        onHand: b.onHand,
        available: availableOf(b),
      }))
    return { kind: 'location', code, location, stockLines }
  }

  return { kind: 'unknown', code }
}

export function scanResultLabel(hit: LookupHit): string {
  if (hit.kind === 'product') return `Matched ${hit.product.sku} · ${hit.product.name}`
  if (hit.kind === 'location') return `Location ${hit.location.code}`
  return 'No match in the catalog'
}

/** Routes/forms a successful scan can open. */
export function scanNavigateTarget(
  mode: ScanMode,
  hit: LookupHit,
): { path: string; label: string } | null {
  if (hit.kind === 'product') {
    if (mode === 'adjust') {
      return {
        path: `/app/inventory/adjustments/new?productId=${hit.product.id}&scan=1`,
        label: 'Open adjustment with SKU',
      }
    }
    if (mode === 'receive') {
      return { path: `/app/procurement/orders?scanSku=${encodeURIComponent(hit.product.sku)}`, label: 'Open POs for receive' }
    }
    if (mode === 'pick') {
      return { path: `/app/sales/orders?scanSku=${encodeURIComponent(hit.product.sku)}`, label: 'Open sales orders' }
    }
    if (mode === 'transfer') {
      return { path: `/app/transfers?scanSku=${encodeURIComponent(hit.product.sku)}`, label: 'Open transfers' }
    }
    return { path: `/app/products/${hit.product.id}`, label: 'Open product' }
  }
  if (hit.kind === 'location') {
    return {
      path: `/app/warehouses/${hit.location.warehouseId}?loc=${hit.location.id}`,
      label: 'Open warehouse / location',
    }
  }
  return null
}
