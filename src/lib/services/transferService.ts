/**
 * Transfer domain facade — approve → dispatch → receive / cancel / discrepancy.
 */
export {
  approveTransfer,
  cancelTransferRequest,
  closeTransferDiscrepancy,
  createTransfer,
  dispatchTransfer,
  receiveTransfer,
  rejectTransfer,
} from '@/lib/services/operations'

import { closeTransferDiscrepancy } from '@/lib/services/operations'

/** Alias for write-off of remaining in-transit qty without destination duplication. */
export function discrepancy(
  id: string,
  input: { kind: 'short' | 'damage'; notes: string; lostByLine?: Record<string, number> },
) {
  return closeTransferDiscrepancy(id, input)
}
