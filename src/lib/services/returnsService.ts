/**
 * Returns domain facade — authorize, inspect, disposition, close.
 */
export {
  approveReturn,
  closeReturn,
  createReturn,
  inspectReturn,
  receiveReturn,
  rejectReturn,
  simulateReturnRefund,
  simulateReturnReplacement,
} from '@/lib/services/operations'

import { receiveReturn } from '@/lib/services/operations'

/** Post stock with Restock / Damaged / Quarantine disposition. */
export function disposition(
  id: string,
  input: { disposition: 'restock' | 'damaged' | 'quarantine'; inspectionNotes?: string },
) {
  return receiveReturn(id, input)
}
