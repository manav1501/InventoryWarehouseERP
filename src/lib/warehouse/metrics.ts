import { calculateAvailable } from '@/lib/domain/stock'
import type { Balance, DomainData, Location, Warehouse } from '@/types'

export function warehouseOnHand(balances: Balance[], warehouseId: string) {
  return balances.filter((b) => b.warehouseId === warehouseId).reduce((s, b) => s + b.onHand, 0)
}

export function warehouseAvailable(balances: Balance[], warehouseId: string) {
  return balances.filter((b) => b.warehouseId === warehouseId).reduce((s, b) => s + calculateAvailable(b), 0)
}

export function warehouseValue(balances: Balance[], warehouseId: string) {
  return balances.filter((b) => b.warehouseId === warehouseId).reduce((s, b) => s + b.onHand * b.unitCost, 0)
}

/** Utilization 0–100+ from live on-hand vs warehouse capacity. */
export function warehouseUtilization(warehouse: Warehouse, balances: Balance[]) {
  if (warehouse.capacityUnits <= 0) return 0
  return Math.round((warehouseOnHand(balances, warehouse.id) / warehouse.capacityUnits) * 1000) / 10
}

export function locationOnHand(balances: Balance[], locationId: string) {
  return balances.filter((b) => b.locationId === locationId).reduce((s, b) => s + b.onHand, 0)
}

export function locationUtilization(location: Location, balances: Balance[]) {
  if (location.capacityUnits <= 0) return 0
  return Math.round((locationOnHand(balances, location.id) / location.capacityUnits) * 1000) / 10
}

export function zoneUtilization(data: DomainData, zoneId: string) {
  const locs = data.locations.filter((l) => l.zoneId === zoneId)
  const capacity = locs.reduce((s, l) => s + l.capacityUnits, 0)
  const used = locs.reduce((s, l) => s + locationOnHand(data.balances, l.id), 0)
  if (capacity <= 0) return 0
  return Math.round((used / capacity) * 1000) / 10
}

export function utilizationTone(pct: number): 'good' | 'warn' | 'bad' {
  if (pct >= 95) return 'bad'
  if (pct >= 75) return 'warn'
  return 'good'
}
