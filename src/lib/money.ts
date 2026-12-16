import { calculateAvailable } from '@/lib/domain/stock'

const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
})

const qtyFmt = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 })

export function round2(n: number) {
  return Math.round((n + Number.EPSILON) * 100) / 100
}

export function formatInr(n: number) {
  return inr.format(Number.isFinite(n) ? n : 0)
}

export function formatQty(n: number) {
  return qtyFmt.format(Number.isFinite(n) ? n : 0)
}

/** Stable alias used across the app; prefers calculateAvailable. */
export function availableOf(b: { onHand: number; reserved: number; damaged: number; quarantined: number }) {
  return calculateAvailable(b)
}

export { calculateAvailable }
