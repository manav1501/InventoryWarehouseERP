import { describe, expect, it } from 'vitest'
import { calculateAvailable } from '@/lib/domain/stock'
import { assertTransition, canTransition } from '@/lib/domain/transitions'
import { resetDemoData } from '@/lib/services/demoService'
import { buildSeed, validateSeed } from '@/seed'
import { useDomainStore } from '@/stores/domainStore'
import { useProductStore } from '@/stores/domainSlices'

describe('Phase G seed + domain layer', () => {
  it('meets minimum entity counts and stock invariants', () => {
    const data = buildSeed()
    expect(() => validateSeed(data)).not.toThrow()
    expect(data.products.length).toBeGreaterThanOrEqual(150)
    expect(data.categories.length).toBeGreaterThanOrEqual(15)
    expect(data.suppliers.length).toBeGreaterThanOrEqual(20)
    expect(data.customers.length).toBeGreaterThanOrEqual(30)
    expect(data.warehouses.length).toBeGreaterThanOrEqual(5)
    expect(data.zones.length).toBeGreaterThanOrEqual(10)
    expect(data.locations.length).toBeGreaterThanOrEqual(30)
    expect(data.balances.length).toBeGreaterThanOrEqual(100)
    expect(data.ledger.length).toBeGreaterThanOrEqual(200)
    expect(data.purchaseOrders.length).toBeGreaterThanOrEqual(30)
    expect(data.salesOrders.length).toBeGreaterThanOrEqual(40)
    expect(data.transfers.length).toBeGreaterThanOrEqual(20)
    expect(data.goodsReceipts.length).toBeGreaterThanOrEqual(20)
    expect(data.adjustments.length).toBeGreaterThanOrEqual(20)
    expect(data.batches.length).toBeGreaterThanOrEqual(30)
    expect(data.serials.length).toBeGreaterThanOrEqual(50)
    expect(data.returns.length).toBeGreaterThanOrEqual(15)
    expect(data.notifications.length).toBeGreaterThanOrEqual(20)
    expect(data.audit.length).toBeGreaterThanOrEqual(50)
    expect(data.users.length).toBeGreaterThanOrEqual(9)
    expect(data.variants.length).toBeGreaterThan(0)
    expect(data.taxConfig.gstRates.length).toBeGreaterThan(0)
  })

  it('keeps available formula non-negative after seed', () => {
    const data = buildSeed()
    data.balances.forEach((b) => {
      expect(calculateAvailable(b)).toBeGreaterThanOrEqual(-0.001)
    })
  })

  it('enforces document transitions', () => {
    expect(canTransition('purchase_order', 'draft', 'submitted')).toBe(true)
    expect(canTransition('sales_order', 'draft', 'shipped')).toBe(false)
    expect(() => assertTransition('transfer', 'requested', 'approved')).not.toThrow()
    expect(() => assertTransition('transfer', 'draft', 'received')).toThrow()
  })

  it('resetDemoData restores seed into domain store', () => {
    useDomainStore.getState().merge({
      products: useDomainStore.getState().data.products.slice(0, 3),
    })
    expect(useDomainStore.getState().data.products.length).toBe(3)
    const restored = resetDemoData()
    expect(restored.products.length).toBeGreaterThanOrEqual(150)
    expect(useProductStore.getState().products.length).toBeGreaterThanOrEqual(150)
  })
})
