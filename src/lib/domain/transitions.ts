import { ServiceError } from '@/lib/services/errors'
import type { PoStatus, ReturnStatus, SoStatus, TransferStatus } from '@/types'

type TransitionMap = Record<string, readonly string[]>

/** Draft → Submitted → Approved → Ordered → Partially Received → Received → Closed (+ Rejected / Cancelled). */
const PO: TransitionMap = {
  draft: ['submitted', 'cancelled'],
  submitted: ['approved', 'rejected', 'cancelled'],
  approved: ['ordered', 'cancelled'],
  ordered: ['partially_received', 'received', 'cancelled'],
  rejected: ['draft', 'cancelled'],
  partially_received: ['received', 'cancelled'],
  received: ['closed'],
  closed: [],
  cancelled: [],
}

const SO: TransitionMap = {
  draft: ['confirmed', 'cancelled'],
  confirmed: ['reserved', 'cancelled'],
  reserved: ['picking', 'cancelled'],
  picking: ['packed', 'cancelled'],
  packed: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: ['closed'],
  closed: [],
  cancelled: [],
}

/** Requested → Approved → In Transit (dispatch) → Partially Received → Received (+ Discrepancy / Cancelled). */
const TR: TransitionMap = {
  draft: ['requested', 'cancelled'],
  requested: ['approved', 'rejected', 'cancelled'],
  approved: ['in_transit', 'cancelled'],
  rejected: ['draft', 'cancelled'],
  in_transit: ['partially_received', 'received', 'discrepancy'],
  partially_received: ['received', 'discrepancy'],
  received: [],
  discrepancy: [],
  cancelled: [],
}

const RT: TransitionMap = {
  requested: ['approved', 'rejected'],
  approved: ['received'],
  rejected: [],
  received: ['closed'],
  closed: [],
}

const MAPS: Record<string, TransitionMap> = {
  purchase_order: PO,
  sales_order: SO,
  transfer: TR,
  return: RT,
}

export type TransitionEntity = 'purchase_order' | 'sales_order' | 'transfer' | 'return'

export function assertTransition(entityType: TransitionEntity, from: string, to: string) {
  const map = MAPS[entityType]
  if (!map) throw new ServiceError(`Unknown entity type for transition: ${entityType}`)
  const allowed = map[from] ?? []
  if (!allowed.includes(to)) {
    throw new ServiceError(`Invalid ${entityType} transition ${from} → ${to}.`)
  }
}

export function canTransition(entityType: TransitionEntity, from: string, to: string) {
  try {
    assertTransition(entityType, from, to)
    return true
  } catch {
    return false
  }
}

export type { PoStatus, SoStatus, TransferStatus, ReturnStatus }
