import type { Balance, LedgerEntry, MovementType } from '@/types'
import { availableOf, round2 } from '@/lib/money'

export class StockError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'StockError'
  }
}

export class StockBook {
  balances: Balance[]
  ledger: LedgerEntry[]
  private seq: number
  private allowNegative: boolean

  constructor(balances: Balance[] = [], ledger: LedgerEntry[] = [], opts?: { allowNegative?: boolean }) {
    this.balances = balances.map((b) => ({ ...b }))
    this.ledger = ledger.map((l) => ({ ...l }))
    this.seq = ledger.length + balances.length + 1
    this.allowNegative = opts?.allowNegative === true
  }

  private next(prefix: string) {
    this.seq += 1
    return `${prefix}_${this.seq}`
  }

  find(productId: string, warehouseId: string, locationId: string, batchId: string | null = null) {
    return this.balances.find(
      (b) =>
        b.productId === productId &&
        b.warehouseId === warehouseId &&
        b.locationId === locationId &&
        (b.batchId ?? null) === batchId,
    )
  }

  ensure(productId: string, warehouseId: string, locationId: string, unitCost: number, batchId: string | null = null) {
    const existing = this.find(productId, warehouseId, locationId, batchId)
    if (existing) return existing
    const created: Balance = {
      id: this.next('bal'),
      productId,
      warehouseId,
      locationId,
      batchId,
      onHand: 0,
      reserved: 0,
      damaged: 0,
      quarantined: 0,
      unitCost,
    }
    this.balances.push(created)
    return created
  }

  private pushLedger(entry: Omit<LedgerEntry, 'id'>) {
    this.ledger.push({ ...entry, id: this.next('led') })
  }

  private assertInvariant(b: Balance) {
    const buckets = round2(b.reserved + b.damaged + b.quarantined)
    if (b.onHand < -0.001 || b.reserved < -0.001 || b.damaged < -0.001 || b.quarantined < -0.001 || buckets - b.onHand > 0.05) {
      throw new StockError('Stock buckets would exceed on-hand quantity.')
    }
  }

  receipt(args: {
    productId: string
    warehouseId: string
    locationId: string
    qty: number
    unitCost: number
    at: string
    movementType: MovementType
    referenceType: string
    referenceId: string
    note: string
    batchId?: string | null
  }) {
    if (args.qty <= 0) throw new StockError('Receipt quantity must be positive.')
    const b = this.ensure(args.productId, args.warehouseId, args.locationId, args.unitCost, args.batchId ?? null)
    const prevVal = b.onHand * b.unitCost
    b.onHand = round2(b.onHand + args.qty)
    b.unitCost = b.onHand > 0 ? round2((prevVal + args.qty * args.unitCost) / b.onHand) : args.unitCost
    this.assertInvariant(b)
    this.pushLedger({
      at: args.at,
      productId: args.productId,
      warehouseId: args.warehouseId,
      locationId: args.locationId,
      batchId: args.batchId ?? null,
      movementType: args.movementType,
      qty: args.qty,
      unitCost: args.unitCost,
      referenceType: args.referenceType,
      referenceId: args.referenceId,
      note: args.note,
    })
    return b
  }

  issue(args: {
    productId: string
    warehouseId: string
    locationId: string
    qty: number
    at: string
    movementType: MovementType
    referenceType: string
    referenceId: string
    note: string
  }) {
    if (args.qty <= 0) throw new StockError('Issue quantity must be positive.')
    let b = this.find(args.productId, args.warehouseId, args.locationId, null)
    if (!b && this.allowNegative) {
      b = this.ensure(args.productId, args.warehouseId, args.locationId, 0, null)
    }
    const available = b ? availableOf(b) : 0
    if (!this.allowNegative && (!b || available + 0.001 < args.qty)) {
      throw new StockError(`Available qty is ${round2(available)} at this location.`)
    }
    if (!b) throw new StockError(`Available qty is ${round2(available)} at this location.`)
    b.onHand = round2(b.onHand - args.qty)
    if (!this.allowNegative) this.assertInvariant(b)
    this.pushLedger({
      at: args.at,
      productId: args.productId,
      warehouseId: args.warehouseId,
      locationId: args.locationId,
      batchId: null,
      movementType: args.movementType,
      qty: -args.qty,
      unitCost: b.unitCost,
      referenceType: args.referenceType,
      referenceId: args.referenceId,
      note: args.note,
    })
    return b
  }

  /** Release reservation then issue. Use for shipments. */
  ship(args: {
    productId: string
    warehouseId: string
    locationId: string
    qty: number
    at: string
    referenceType: string
    referenceId: string
    note: string
  }) {
    this.release(args.productId, args.warehouseId, args.locationId, args.qty)
    return this.issue({ ...args, movementType: 'SALES_ISSUE' })
  }

  delta(args: {
    productId: string
    warehouseId: string
    locationId: string
    qtyDelta: number
    at: string
    movementType: MovementType
    referenceType: string
    referenceId: string
    note: string
    unitCost: number
  }) {
    if (args.qtyDelta === 0) return
    if (args.qtyDelta > 0) {
      this.receipt({
        productId: args.productId,
        warehouseId: args.warehouseId,
        locationId: args.locationId,
        qty: args.qtyDelta,
        unitCost: args.unitCost,
        at: args.at,
        movementType: args.movementType,
        referenceType: args.referenceType,
        referenceId: args.referenceId,
        note: args.note,
      })
      return
    }
    this.issue({
      productId: args.productId,
      warehouseId: args.warehouseId,
      locationId: args.locationId,
      qty: Math.abs(args.qtyDelta),
      at: args.at,
      movementType: args.movementType,
      referenceType: args.referenceType,
      referenceId: args.referenceId,
      note: args.note,
    })
  }

  reserve(productId: string, warehouseId: string, locationId: string, qty: number) {
    const b = this.find(productId, warehouseId, locationId, null)
    const available = b ? availableOf(b) : 0
    if (!b || available + 0.001 < qty) {
      throw new StockError(`Available qty is ${round2(available)} — cannot reserve ${qty}.`)
    }
    b.reserved = round2(b.reserved + qty)
    this.assertInvariant(b)
  }

  release(productId: string, warehouseId: string, locationId: string, qty: number) {
    const b = this.find(productId, warehouseId, locationId, null)
    if (!b || b.reserved + 0.001 < qty) {
      throw new StockError('Reserved quantity is lower than the release.')
    }
    b.reserved = round2(b.reserved - qty)
  }

  reclass(productId: string, warehouseId: string, locationId: string, field: 'damaged' | 'quarantined', qty: number, at: string, note: string) {
    const b = this.find(productId, warehouseId, locationId, null)
    const available = b ? availableOf(b) : 0
    if (!b || qty <= 0 || available + 0.001 < qty) {
      throw new StockError(`Available qty is ${round2(available)} for ${field} reclass.`)
    }
    b[field] = round2(b[field] + qty)
    this.assertInvariant(b)
    this.pushLedger({
      at,
      productId,
      warehouseId,
      locationId,
      batchId: null,
      movementType: field === 'damaged' ? 'DAMAGE' : 'QUARANTINE',
      qty: 0,
      unitCost: b.unitCost,
      referenceType: 'RECLASS',
      referenceId: b.id,
      note,
    })
  }

  /** Move units out of damaged/quarantined back to available (on-hand unchanged). */
  releaseBucket(productId: string, warehouseId: string, locationId: string, field: 'damaged' | 'quarantined', qty: number, at: string, note: string) {
    const b = this.find(productId, warehouseId, locationId, null)
    if (!b || qty <= 0 || b[field] + 0.001 < qty) {
      throw new StockError(`${field} quantity is lower than the release.`)
    }
    b[field] = round2(b[field] - qty)
    this.assertInvariant(b)
    this.pushLedger({
      at,
      productId,
      warehouseId,
      locationId,
      batchId: null,
      movementType: field === 'quarantined' ? 'RELEASE_QUARANTINE' : 'DAMAGE',
      qty: 0,
      unitCost: b.unitCost,
      referenceType: 'RECLASS',
      referenceId: b.id,
      note,
    })
  }

  availableAt(productId: string, warehouseId: string, locationId: string) {
    const b = this.find(productId, warehouseId, locationId, null)
    return b ? availableOf(b) : 0
  }
}
