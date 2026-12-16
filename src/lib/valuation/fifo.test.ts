import { describe, expect, it } from 'vitest'
import { fifoLines } from '@/lib/valuation/fifo'
import { weightedAverageLines } from '@/lib/valuation/weightedAverage'
import type { Balance, DomainData, LedgerEntry } from '@/types'

function stub(ledger: LedgerEntry[], balances: Balance[]): DomainData {
  return {
    products: [
      {
        id: 'p1',
        sku: 'SKU-1',
        name: 'Widget',
        deletedAt: null,
      },
    ],
    warehouses: [{ id: 'w1', name: 'Main' }],
    balances,
    ledger,
  } as unknown as DomainData
}

describe('valuation simulations', () => {
  it('FIFO consumes earliest layers first', () => {
    const ledger: LedgerEntry[] = [
      {
        id: '1',
        at: '2026-01-01T00:00:00.000Z',
        productId: 'p1',
        warehouseId: 'w1',
        locationId: 'l1',
        batchId: null,
        movementType: 'PURCHASE_RECEIPT',
        qty: 10,
        unitCost: 100,
        referenceType: 'GRN',
        referenceId: 'g1',
        note: '',
      },
      {
        id: '2',
        at: '2026-01-05T00:00:00.000Z',
        productId: 'p1',
        warehouseId: 'w1',
        locationId: 'l1',
        batchId: null,
        movementType: 'PURCHASE_RECEIPT',
        qty: 10,
        unitCost: 120,
        referenceType: 'GRN',
        referenceId: 'g2',
        note: '',
      },
      {
        id: '3',
        at: '2026-01-10T00:00:00.000Z',
        productId: 'p1',
        warehouseId: 'w1',
        locationId: 'l1',
        batchId: null,
        movementType: 'SALES_ISSUE',
        qty: -8,
        unitCost: 100,
        referenceType: 'SO',
        referenceId: 's1',
        note: '',
      },
    ]
    const balances: Balance[] = [
      {
        id: 'b1',
        productId: 'p1',
        warehouseId: 'w1',
        locationId: 'l1',
        batchId: null,
        onHand: 12,
        reserved: 0,
        damaged: 0,
        quarantined: 0,
        unitCost: 110,
      },
    ]
    const { lines, total } = fifoLines(stub(ledger, balances))
    expect(lines).toHaveLength(1)
    expect(lines[0]!.onHand).toBe(12)
    expect(lines[0]!.value).toBe(1400)
    expect(total).toBe(1400)
  })

  it('WAC uses balance unitCost × onHand', () => {
    const balances: Balance[] = [
      {
        id: 'b1',
        productId: 'p1',
        warehouseId: 'w1',
        locationId: 'l1',
        batchId: null,
        onHand: 5,
        reserved: 0,
        damaged: 0,
        quarantined: 0,
        unitCost: 110,
      },
    ]
    const { total, lines } = weightedAverageLines(stub([], balances), balances)
    expect(lines[0]!.value).toBe(550)
    expect(total).toBe(550)
  })
})
