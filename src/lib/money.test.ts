import { describe, expect, it } from 'vitest'
import { calculateAvailable } from '@/lib/domain/stock'
import { availableOf, formatInr, round2 } from '@/lib/money'

describe('money helpers', () => {
  it('rounds to two decimals', () => {
    expect(round2(10.006)).toBe(10.01)
  })

  it('formats INR for Indian locale', () => {
    expect(formatInr(16126020)).toContain('₹')
  })

  it('computes available stock via calculateAvailable', () => {
    const bal = { onHand: 20, reserved: 5, damaged: 2, quarantined: 1 }
    expect(calculateAvailable(bal)).toBe(12)
    expect(availableOf(bal)).toBe(12)
  })
})
