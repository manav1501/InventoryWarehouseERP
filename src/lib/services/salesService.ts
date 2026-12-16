/**
 * Sales domain facade — confirm → reserve → pick → pack → ship → deliver / cancel.
 */
export {
  cancelSalesOrder,
  closeSalesOrder,
  confirmSalesOrder,
  createSalesOrder,
  deliverSalesOrder,
  progressSalesOrder,
  recordSalesPayment,
  reserveSalesOrder,
  shipSalesOrder,
  simulateSalesRefund,
  updateSalesOrder,
} from '@/lib/services/operations'

import { progressSalesOrder } from '@/lib/services/operations'

export function pick(id: string) {
  return progressSalesOrder(id, 'picking')
}

export function pack(id: string) {
  return progressSalesOrder(id, 'packed')
}
