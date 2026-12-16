/** Canonical available-stock formula used across UI, services, and seed validation. */
export function calculateAvailable(balance: {
  onHand: number
  reserved: number
  damaged: number
  quarantined: number
}) {
  const n = balance.onHand - balance.reserved - balance.damaged - balance.quarantined
  return Math.round((n + Number.EPSILON) * 100) / 100
}
