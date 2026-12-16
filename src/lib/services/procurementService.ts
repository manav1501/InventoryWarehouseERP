/**
 * Procurement domain facade — single entry for PO / GRN mutations.
 * Delegates to operations so UI and tests share one source of truth.
 */
export {
  approvePurchaseOrder,
  cancelPurchaseOrder,
  closePurchaseOrder,
  convertRequisition,
  createPurchaseInvoiceFromPo,
  createPurchaseOrder,
  createRequisition,
  orderPurchaseOrder,
  receivePurchaseOrder,
  recordPurchasePayment,
  rejectPurchaseOrder,
  reopenRejectedPurchaseOrder,
  submitPurchaseOrder,
  updatePurchaseOrder,
} from '@/lib/services/operations'

import { receivePurchaseOrder } from '@/lib/services/operations'

/** Alias: post a goods receipt (full or partial lines). */
export function receiveGRN(
  poId: string,
  qtys: Record<string, number>,
  opts?: { locationId?: string; notes?: string; discrepancy?: 'none' | 'short' | 'over' | 'damage' },
) {
  return receivePurchaseOrder(poId, qtys, opts)
}

/** Alias: partial receive uses the same GRN path with subset quantities. */
export function partialReceive(
  poId: string,
  qtys: Record<string, number>,
  opts?: { locationId?: string; notes?: string; discrepancy?: 'none' | 'short' | 'over' | 'damage' },
) {
  return receivePurchaseOrder(poId, qtys, opts)
}
