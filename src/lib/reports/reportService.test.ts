import { describe, expect, it } from 'vitest'
import { buildReport } from '@/lib/reports/reportService'
import { buildSeed } from '@/seed'

const filters = { warehouseId: 'all', categoryId: 'all', from: '2026-01-01', to: '2026-12-31' }

describe('Phase K reportService', () => {
  it('builds core catalog reports with rows from live seed', () => {
    const data = buildSeed()
    const keys = [
      'inventory-summary',
      'inventory-valuation',
      'low-stock',
      'out-of-stock',
      'purchase-report',
      'sales-report',
      'transfer-report',
      'batch-expiry',
      'serial-report',
      'returns-report',
      'order-fulfillment',
      'audit-report',
      'warehouse-utilization',
      'gst-summary',
    ] as const
    keys.forEach((key) => {
      const built = buildReport(key, data, filters)
      expect(built.rows.length).toBeGreaterThan(0)
    })
  })

  it('resolves legacy aliases', () => {
    const data = buildSeed()
    expect(buildReport('stock-on-hand', data, filters).key).toBe('inventory-summary')
    expect(buildReport('purchase-orders', data, filters).key).toBe('purchase-report')
  })

  it('respects warehouse filter on inventory summary', () => {
    const data = buildSeed()
    const wh = data.warehouses[0]!
    const all = buildReport('inventory-summary', data, filters)
    const scoped = buildReport('inventory-summary', data, { ...filters, warehouseId: wh.id })
    expect(scoped.rows.length).toBeLessThanOrEqual(all.rows.length)
    expect(scoped.rows.every((r) => r.Warehouse === wh.name)).toBe(true)
  })
})
