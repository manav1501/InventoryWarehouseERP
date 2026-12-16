import { beforeEach, describe, expect, it } from 'vitest'
import { calculateAvailable } from '@/lib/domain/stock'
import { assertTransition, canTransition } from '@/lib/domain/transitions'
import { ServiceError } from '@/lib/services/errors'
import * as inventoryService from '@/lib/services/inventoryService'
import * as procurementService from '@/lib/services/procurementService'
import * as returnsService from '@/lib/services/returnsService'
import * as salesService from '@/lib/services/salesService'
import * as transferService from '@/lib/services/transferService'
import * as valuationService from '@/lib/services/valuationService'
import { availableOf, round2 } from '@/lib/money'
import { buildSeed } from '@/seed'
import { useAuthStore } from '@/stores/authStore'
import { useDomainStore } from '@/stores/domainStore'
import { useSettingsStore } from '@/stores/settingsStore'

function signIn(userId: string) {
  useAuthStore.setState({
    session: {
      userId,
      token: 'test-token',
      mfaVerified: true,
      profileComplete: true,
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString(),
    },
    otpAttempts: 0,
    otpIssuedAt: null,
    otpExpiresAt: null,
  })
}

function resetWorld() {
  useDomainStore.getState().replaceAll(buildSeed())
  useSettingsStore.setState({ allowOverReceive: false, allowNegativeStock: false })
  signIn('usr_admin')
}

function totalOnHand(productId: string) {
  return round2(
    useDomainStore
      .getState()
      .data.balances.filter((b) => b.productId === productId)
      .reduce((s, b) => s + b.onHand, 0),
  )
}

function assertBalancesHealthy() {
  useDomainStore.getState().data.balances.forEach((b) => {
    expect(calculateAvailable(b)).toBeCloseTo(availableOf(b), 5)
    expect(calculateAvailable(b)).toBeGreaterThanOrEqual(-0.001)
    expect(b.onHand).toBeGreaterThanOrEqual(-0.001)
  })
}

beforeEach(() => {
  resetWorld()
})

describe('Phase J domain services + invariants', () => {
  it('keeps available = onHand − reserved − damaged − quarantined after seed', () => {
    assertBalancesHealthy()
  })

  it('blocks uncontrolled PO over-receive unless settings allow it', () => {
    const data = useDomainStore.getState().data
    const po = data.purchaseOrders.find((p) => ['ordered', 'approved', 'partially_received'].includes(p.status) && p.lines.some((l) => l.qty - l.receivedQty > 0))
    expect(po).toBeTruthy()
    const line = po!.lines.find((l) => l.qty - l.receivedQty > 0)!
    const outstanding = round2(line.qty - line.receivedQty)
    const auditBefore = data.audit.length

    expect(() =>
      procurementService.receiveGRN(po!.id, { [line.id]: outstanding + 5 }),
    ).toThrow(ServiceError)

    useSettingsStore.setState({ allowOverReceive: true })
    procurementService.partialReceive(po!.id, { [line.id]: Math.min(1, outstanding) || 1 })
    const after = useDomainStore.getState().data
    expect(after.audit.length).toBeGreaterThan(auditBefore)
    expect(after.goodsReceipts[0]?.purchaseOrderId).toBe(po!.id)
    assertBalancesHealthy()
  })

  it('refuses SO reserve when available is insufficient', () => {
    const data = useDomainStore.getState().data
    const so = data.salesOrders.find((s) => s.status === 'confirmed')
    expect(so).toBeTruthy()
    const loc = data.locations.find((l) => l.warehouseId === so!.warehouseId && l.code.includes('-PCK-A01'))
    expect(loc).toBeTruthy()

    // Drain available for first line product at pick location.
    const line = so!.lines[0]!
    const bal = data.balances.find((b) => b.productId === line.productId && b.warehouseId === so!.warehouseId && b.locationId === loc!.id)
    if (bal && availableOf(bal) > 0) {
      inventoryService.adjust({
        warehouseId: so!.warehouseId,
        productId: line.productId,
        locationId: loc!.id,
        qtyDelta: -availableOf(bal),
        reasonCode: 'Correction',
        notes: 'Phase J drain for reserve test',
      })
    }

    expect(() => salesService.reserveSalesOrder(so!.id)).toThrow(ServiceError)
    assertBalancesHealthy()
  })

  it('transfer dispatch + receive never duplicates on-hand', () => {
    const data = useDomainStore.getState().data
    const tr = data.transfers.find((t) => t.status === 'approved' && t.lines.length > 0)
    expect(tr).toBeTruthy()
    const productId = tr!.lines[0]!.productId
    const before = totalOnHand(productId)
    const moveQty = tr!.lines.filter((l) => l.productId === productId).reduce((s, l) => s + l.qty, 0)
    const auditBefore = data.audit.length
    const ntfBefore = data.notifications.length

    transferService.dispatchTransfer(tr!.id)
    const mid = useDomainStore.getState().data
    expect(mid.transfers.find((t) => t.id === tr!.id)?.status).toBe('in_transit')
    expect(totalOnHand(productId)).toBeCloseTo(round2(before - moveQty), 5)
    expect(mid.audit.length).toBeGreaterThan(auditBefore)

    const qtys: Record<string, number> = {}
    mid.transfers
      .find((t) => t.id === tr!.id)!
      .lines.forEach((l) => {
        qtys[l.id] = l.inTransitQty
      })
    transferService.receiveTransfer(tr!.id, qtys)
    const after = useDomainStore.getState().data
    expect(after.transfers.find((t) => t.id === tr!.id)?.status).toBe('received')
    expect(totalOnHand(productId)).toBeCloseTo(before, 5)
    expect(after.notifications.length).toBeGreaterThan(ntfBefore)
    assertBalancesHealthy()
  })

  it('enforces status transitions and rejects illegal jumps', () => {
    expect(canTransition('sales_order', 'confirmed', 'reserved')).toBe(true)
    expect(canTransition('sales_order', 'draft', 'shipped')).toBe(false)
    expect(() => assertTransition('transfer', 'requested', 'in_transit')).toThrow()
    expect(() => assertTransition('purchase_order', 'ordered', 'partially_received')).not.toThrow()
  })

  it('checks permissions inside services for sensitive actions', () => {
    signIn('usr_auditor')
    const so = useDomainStore.getState().data.salesOrders.find((s) => s.status === 'packed')
      ?? useDomainStore.getState().data.salesOrders.find((s) => s.status === 'confirmed')
    expect(so).toBeTruthy()
    expect(() => salesService.shipSalesOrder(so!.id)).toThrow(ServiceError)
    expect(() => salesService.confirmSalesOrder(so!.id)).toThrow(ServiceError)
  })

  it('writes audit on inventory adjust and returns disposition path exists', () => {
    const data = useDomainStore.getState().data
    const bal = data.balances.find((b) => availableOf(b) >= 2)
    expect(bal).toBeTruthy()
    const auditBefore = data.audit.length
    inventoryService.adjust({
      warehouseId: bal!.warehouseId,
      productId: bal!.productId,
      locationId: bal!.locationId,
      qtyDelta: -1,
      reasonCode: 'Shrinkage',
      notes: 'Phase J audit check',
    })
    expect(useDomainStore.getState().data.audit.length).toBeGreaterThan(auditBefore)
    assertBalancesHealthy()

    const rma = useDomainStore.getState().data.returns.find((r) => r.status === 'approved' && r.kind === 'customer')
    if (rma) {
      const beforeAvail = round2(
        useDomainStore
          .getState()
          .data.balances.filter((b) => b.warehouseId === rma.warehouseId && b.productId === rma.lines[0]!.productId)
          .reduce((s, b) => s + availableOf(b), 0),
      )
      returnsService.disposition(rma.id, { disposition: 'restock', inspectionNotes: 'Phase J QC OK' })
      const afterAvail = round2(
        useDomainStore
          .getState()
          .data.balances.filter((b) => b.warehouseId === rma.warehouseId && b.productId === rma.lines[0]!.productId)
          .reduce((s, b) => s + availableOf(b), 0),
      )
      expect(afterAvail).toBeGreaterThanOrEqual(beforeAvail)
      assertBalancesHealthy()
    }
  })

  it('exposes valuationService fifo and weightedAverage simulations', () => {
    const data = useDomainStore.getState().data
    const wac = valuationService.weightedAverage('all', data)
    const fifo = valuationService.fifo('all', data)
    expect(wac.total).toBeGreaterThan(0)
    expect(fifo.total).toBeGreaterThan(0)
    expect(wac.lines.length).toBeGreaterThan(0)
  })
})
