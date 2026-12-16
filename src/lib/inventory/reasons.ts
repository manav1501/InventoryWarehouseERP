export const ADJUSTMENT_REASON_CODES = [
  'CycleCount',
  'Damage',
  'Found',
  'Shrinkage',
  'Correction',
  'Other',
] as const

export type AdjustmentReasonCode = (typeof ADJUSTMENT_REASON_CODES)[number]

export function reasonLabel(code: AdjustmentReasonCode) {
  switch (code) {
    case 'CycleCount':
      return 'Cycle count'
    case 'Damage':
      return 'Damage'
    case 'Found':
      return 'Found stock'
    case 'Shrinkage':
      return 'Shrinkage'
    case 'Correction':
      return 'Correction'
    default:
      return 'Other'
  }
}
