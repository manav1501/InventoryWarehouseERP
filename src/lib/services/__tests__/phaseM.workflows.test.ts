import { beforeEach, describe, expect, it } from 'vitest'
import { calculateAvailable } from '@/lib/domain/stock'
import { ServiceError } from '@/lib/services/errors'
import * as inventoryService from '@/lib/services/inventoryService'
import { resetDemo } from '@/lib/services/operations'
import * as procurementService from '@/lib/services/procurementService'
import * as returnsService from '@/lib/services/returnsService'
import * as salesService from '@/lib/services/salesService'
import * as transferService from '@/lib/services/transferService'
import { availableOf, round2 } from '@/lib/money'
import { buildSeed, validateSeed } from '@/seed'
import { DEMO_ACCOUNTS } from '@/config/demoAccounts'
import { can, ROLE_LABEL } from '@/config/permissions'
import { NAV } from '@/config/navigation'
import { buildReport } from '@/lib/reports/reportService'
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

function totalAvailable(productId: string, warehouseId?: string) {
  return round2(
    useDomainStore
      .getState()
      .data.balances.filter((b) => b.productId === productId && (!warehouseId || b.warehouseId === warehouseId))
      .reduce((s, b) => s + availableOf(b), 0),
  )
}

function totalDamaged(productId: string, warehouseId: string) {
  return round2(
    useDomainStore
      .getState()
      .data.balances.filter((b) => b.productId === productId && b.warehouseId === warehouseId)
      .reduce((s, b) => s + b.damaged, 0),
  )
}

function totalQuarantined(productId: string, warehouseId: string) {
  return round2(
    useDomainStore
      .getState()
      .data.balances.filter((b) => b.productId === productId && b.warehouseId === warehouseId)
      .reduce((s, b) => s + b.quarantined, 0),
  )
}

function assertBalancesHealthy() {
  useDomainStore.getState().data.balances.forEach((b) => {
    expect(calculateAvailable(b)).toBeCloseTo(availableOf(b), 5)
    expect(calculateAvailable(b)).toBeGreaterThanOrEqual(-0.001)
  })
}

beforeEach(() => {
  resetWorld()
})

describe('Phase M — seed integrity & personas', () => {
  it('validateSeed passes with expanded FK checks', () => {
    expect(() => validateSeed(buildSeed())).not.toThrow()
  })

  it('seeds nine demo accounts matching ROLE_LABEL keys', () => {
    expect(DEMO_ACCOUNTS).toHaveLength(9)
    const roles = new Set(DEMO_ACCOUNTS.map((a) => a.roleKey))
    expect(roles.size).toBe(9)
    DEMO_ACCOUNTS.forEach((account) => {
      expect(ROLE_LABEL[account.roleKey]).toBeTruthy()
      expect(useDomainStore.getState().data.users.some((u) => u.email === account.email)).toBe(true)
    })
  })

  it('filters NAV for auditor vs admin', () => {
    const adminNav = NAV.filter((item) => can('admin', item.module, 'view'))
    const auditorNav = NAV.filter((item) => can('auditor', item.module, 'view'))
    const staffNav = NAV.filter((item) => can('warehouse_staff', item.module, 'view'))
    expect(adminNav.length).toBe(18)
    expect(auditorNav.some((i) => i.module === 'audit')).toBe(true)
    expect(staffNav.length).toBeLessThan(adminNav.length)
    expect(staffNav.some((i) => i.module === 'users')).toBe(false)
    expect(can('auditor', 'sales', 'create')).toBe(false)
    expect(can('auditor', 'procurement', 'approve')).toBe(false)
    expect(can('warehouse_staff', 'settings', 'manage_settings')).toBe(false)
    expect(can('admin', 'settings', 'manage_settings')).toBe(true)
  })
})

describe('Phase M — PO receive inventory delta', () => {
  it('partial then full receive raises on-hand and posts GRN + audit', () => {
    const data = useDomainStore.getState().data
    const po = data.purchaseOrders.find(
      (p) => ['ordered', 'approved'].includes(p.status) && p.lines.some((l) => l.qty - l.receivedQty >= 2),
    )
    expect(po).toBeTruthy()
    const line = po!.lines.find((l) => l.qty - l.receivedQty >= 2)!
    const before = totalOnHand(line.productId)
    const auditBefore = data.audit.length
    const outstanding = round2(line.qty - line.receivedQty)
    const first = Math.min(1, outstanding)

    procurementService.partialReceive(po!.id, { [line.id]: first })
    const mid = useDomainStore.getState().data
    const midPo = mid.purchaseOrders.find((p) => p.id === po!.id)!
    const midLine = midPo.lines.find((l) => l.id === line.id)!
    expect(midLine.receivedQty).toBeCloseTo(round2(line.receivedQty + first), 5)
    expect(totalOnHand(line.productId)).toBeCloseTo(round2(before + first), 5)
    expect(midPo.status).toBe('partially_received')
    expect(mid.goodsReceipts[0]?.purchaseOrderId).toBe(po!.id)

    const rest = round2(midLine.qty - midLine.receivedQty)
    const qtys: Record<string, number> = {}
    midPo.lines.forEach((l) => {
      qtys[l.id] = round2(l.qty - l.receivedQty)
    })
    procurementService.receiveGRN(po!.id, qtys)
    const after = useDomainStore.getState().data
    const afterPo = after.purchaseOrders.find((p) => p.id === po!.id)!
    expect(afterPo.status).toBe('received')
    expect(totalOnHand(line.productId)).toBeCloseTo(round2(before + outstanding), 5)
    expect(after.audit.length).toBeGreaterThan(auditBefore)
    assertBalancesHealthy()
    void rest
  })
})

describe('Phase M — SO reserve → pack → ship', () => {
  it('ships packed order: on-hand↓ reserved↓ reservation consumed + shipment', () => {
    const data = useDomainStore.getState().data
    const so = data.salesOrders.find((s) => s.status === 'confirmed' && s.lines.every((l) => l.qty > 0))
    expect(so).toBeTruthy()
    const productId = so!.lines[0]!.productId
    const shipQty = so!.lines.filter((l) => l.productId === productId).reduce((s, l) => s + l.qty, 0)
    const beforeOnHand = totalOnHand(productId)

    salesService.reserveSalesOrder(so!.id)
    expect(useDomainStore.getState().data.salesOrders.find((s) => s.id === so!.id)?.status).toBe('reserved')
    salesService.pick(so!.id)
    salesService.pack(so!.id)
    expect(useDomainStore.getState().data.salesOrders.find((s) => s.id === so!.id)?.status).toBe('packed')

    const reservedMid = round2(
      useDomainStore
        .getState()
        .data.balances.filter((b) => b.productId === productId && b.warehouseId === so!.warehouseId)
        .reduce((s, b) => s + b.reserved, 0),
    )
    expect(reservedMid).toBeGreaterThan(0)

    salesService.shipSalesOrder(so!.id, { carrier: 'QA Carrier', awb: 'AWBQA001' })
    const after = useDomainStore.getState().data
    const shipped = after.salesOrders.find((s) => s.id === so!.id)!
    expect(shipped.status).toBe('shipped')
    expect(totalOnHand(productId)).toBeCloseTo(round2(beforeOnHand - shipQty), 5)
    expect(
      after.reservations.filter((r) => r.referenceType === 'SO' && r.referenceId === so!.id && r.status === 'consumed').length,
    ).toBeGreaterThan(0)
    expect(after.shipments.some((s) => s.salesOrderId === so!.id)).toBe(true)
    assertBalancesHealthy()
  })

  it('cancel after reserve releases reserved qty', () => {
    const so = useDomainStore.getState().data.salesOrders.find((s) => s.status === 'confirmed')
    expect(so).toBeTruthy()
    const productId = so!.lines[0]!.productId
    const beforeAvail = totalAvailable(productId, so!.warehouseId)
    salesService.reserveSalesOrder(so!.id)
    expect(totalAvailable(productId, so!.warehouseId)).toBeLessThan(beforeAvail)
    salesService.cancelSalesOrder(so!.id)
    expect(useDomainStore.getState().data.salesOrders.find((s) => s.id === so!.id)?.status).toBe('cancelled')
    expect(totalAvailable(productId, so!.warehouseId)).toBeCloseTo(beforeAvail, 5)
    assertBalancesHealthy()
  })
})

describe('Phase M — transfer discrepancy write-off', () => {
  it('short write-off reduces total on-hand without destination inflate', () => {
    const data = useDomainStore.getState().data
    const tr = data.transfers.find((t) => t.status === 'approved' && t.lines.length > 0)
    expect(tr).toBeTruthy()
    const productId = tr!.lines[0]!.productId
    const moveQty = tr!.lines.filter((l) => l.productId === productId).reduce((s, l) => s + l.qty, 0)
    const before = totalOnHand(productId)

    transferService.dispatchTransfer(tr!.id)
    expect(totalOnHand(productId)).toBeCloseTo(round2(before - moveQty), 5)

    const mid = useDomainStore.getState().data.transfers.find((t) => t.id === tr!.id)!
    const firstLine = mid.lines[0]!
    const partial = Math.max(1, Math.floor(firstLine.inTransitQty / 2))
    transferService.receiveTransfer(tr!.id, { [firstLine.id]: partial })
    const afterPartial = totalOnHand(productId)

    transferService.discrepancy(tr!.id, { kind: 'short', notes: 'Phase M short write-off' })
    const after = useDomainStore.getState().data
    expect(after.transfers.find((t) => t.id === tr!.id)?.status).toMatch(/received|closed|cancelled|discrepancy|short/)
    expect(totalOnHand(productId)).toBeLessThanOrEqual(afterPartial + 0.001)
    expect(totalOnHand(productId)).toBeLessThan(before)
    assertBalancesHealthy()
  })
})

describe('Phase M — returns dispositions', () => {
  it('restock raises available for approved customer RMA', () => {
    const rma = useDomainStore.getState().data.returns.find((r) => r.status === 'approved' && r.kind === 'customer' && r.lines.length > 0)
    expect(rma).toBeTruthy()
    const line = rma!.lines[0]!
    const before = totalAvailable(line.productId, rma!.warehouseId)
    returnsService.disposition(rma!.id, { disposition: 'restock', inspectionNotes: 'Phase M restock OK' })
    expect(useDomainStore.getState().data.returns.find((r) => r.id === rma!.id)?.disposition).toBe('restock')
    expect(totalAvailable(line.productId, rma!.warehouseId)).toBeCloseTo(round2(before + line.qty), 5)
    assertBalancesHealthy()
  })

  it('damaged disposition increases damaged bucket', () => {
    const rma = useDomainStore.getState().data.returns.find((r) => r.status === 'approved' && r.kind === 'customer' && r.lines.length > 0)
    expect(rma).toBeTruthy()
    const line = rma!.lines[0]!
    const before = totalDamaged(line.productId, rma!.warehouseId)
    returnsService.disposition(rma!.id, { disposition: 'damaged', inspectionNotes: 'Phase M damaged' })
    expect(totalDamaged(line.productId, rma!.warehouseId)).toBeCloseTo(round2(before + line.qty), 5)
    assertBalancesHealthy()
  })

  it('quarantine disposition increases quarantined bucket', () => {
    const rma = useDomainStore.getState().data.returns.find((r) => r.status === 'approved' && r.kind === 'customer' && r.lines.length > 0)
    expect(rma).toBeTruthy()
    const line = rma!.lines[0]!
    const before = totalQuarantined(line.productId, rma!.warehouseId)
    returnsService.disposition(rma!.id, { disposition: 'quarantine', inspectionNotes: 'Phase M quarantine' })
    expect(totalQuarantined(line.productId, rma!.warehouseId)).toBeCloseTo(round2(before + line.qty), 5)
    assertBalancesHealthy()
  })
})

describe('Phase M — demo reset + reports', () => {
  it('resetDemo is admin-only, wipes mutations, writes DEMO_RESET audit', () => {
    const bal = useDomainStore.getState().data.balances.find((b) => availableOf(b) >= 2)!
    inventoryService.adjust({
      warehouseId: bal.warehouseId,
      productId: bal.productId,
      locationId: bal.locationId,
      qtyDelta: -1,
      reasonCode: 'Shrinkage',
      notes: 'Phase M mutation before reset',
    })
    const mutatedCount = useDomainStore.getState().data.adjustments.length

    signIn('usr_auditor')
    expect(() => resetDemo()).toThrow(ServiceError)

    signIn('usr_admin')
    resetDemo()
    const after = useDomainStore.getState().data
    expect(after.adjustments.length).toBeLessThan(mutatedCount)
    expect(after.products.length).toBeGreaterThanOrEqual(150)
    expect(after.audit[0]?.action).toBe('DEMO_RESET')
    expect(() => validateSeed(after)).not.toThrow()
  })

  it('report builders return rows from live seed state', () => {
    const data = useDomainStore.getState().data
    const filters = { warehouseId: 'all', categoryId: 'all', from: '2026-01-01', to: '2026-12-31' }
    const stock = buildReport('inventory-summary', data, filters)
    const low = buildReport('low-stock', data, filters)
    expect(stock.rows.length).toBeGreaterThan(0)
    expect(low.rows.length).toBeGreaterThanOrEqual(0)
  })
})
