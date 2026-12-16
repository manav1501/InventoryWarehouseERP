/**
 * Inventory domain facade — adjust, reserve/release, cycle count, reclass.
 */
export {
  createCycleCount,
  postAdjustment,
  postCycleCount,
  reclassStock,
  releaseStock,
  reserveStock,
} from '@/lib/services/operations'

import { postAdjustment, postCycleCount, releaseStock, reserveStock } from '@/lib/services/operations'

export function adjust(
  input: Parameters<typeof postAdjustment>[0],
) {
  return postAdjustment(input)
}

export function reserve(input: Parameters<typeof reserveStock>[0]) {
  return reserveStock(input)
}

export function release(reservationId: string) {
  return releaseStock(reservationId)
}

export function cycleCount(id: string, counted: Record<string, number>) {
  return postCycleCount(id, counted)
}
