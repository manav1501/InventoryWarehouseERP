import { fifoLines } from '@/lib/valuation/fifo'
import { weightedAverageLines } from '@/lib/valuation/weightedAverage'
import type { Balance, DomainData } from '@/types'
import { readDb } from '@/lib/services/guard'
import { scopedBalances } from '@/lib/selectors'

/** FIFO inventory valuation simulation (frontend-only; does not mutate domain). */
export function fifo(warehouseId?: string, data?: DomainData) {
  return fifoLines(data ?? readDb(), warehouseId)
}

/** Weighted-average valuation simulation from live balances. */
export function weightedAverage(warehouseId?: string, data?: DomainData, balances?: Balance[]) {
  const domain = data ?? readDb()
  const bals = balances ?? scopedBalances(domain, warehouseId ?? 'all')
  return weightedAverageLines(domain, bals)
}
