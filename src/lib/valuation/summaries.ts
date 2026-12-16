import { round2 } from '@/lib/money'
import type { DomainData } from '@/types'

export function writeOffValue(data: DomainData) {
  return round2(
    data.ledger
      .filter((l) => l.movementType === 'SCRAP' || l.movementType === 'DAMAGE')
      .reduce((s, l) => s + Math.abs(l.qty) * (l.unitCost || 0), 0),
  )
}

export function cogsSimulation(data: DomainData) {
  return round2(
    data.ledger
      .filter((l) => l.movementType === 'SALES_ISSUE')
      .reduce((s, l) => s + Math.abs(l.qty) * (l.unitCost || 0), 0),
  )
}

export function adjustmentValueImpact(data: DomainData) {
  return round2(
    data.ledger
      .filter((l) => l.movementType === 'ADJUSTMENT' || l.movementType === 'CYCLE_COUNT')
      .reduce((s, l) => s + l.qty * (l.unitCost || 0), 0),
  )
}

export function openReceivables(data: DomainData) {
  return round2(
    data.invoices
      .filter((i) => i.kind === 'sales' && i.status !== 'paid' && i.status !== 'void')
      .reduce((s, i) => s + (i.total - i.paid), 0),
  )
}

export function openPayables(data: DomainData) {
  return round2(
    data.invoices
      .filter((i) => i.kind === 'purchase' && i.status !== 'paid' && i.status !== 'void')
      .reduce((s, i) => s + (i.total - i.paid), 0),
  )
}

export function costHistoryRows(data: DomainData, limit = 80) {
  return data.ledger
    .filter(
      (l) =>
        l.movementType === 'PURCHASE_RECEIPT' ||
        l.movementType === 'OPENING_BALANCE' ||
        l.movementType === 'ADJUSTMENT',
    )
    .slice()
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
    .slice(0, limit)
    .map((l) => {
      const product = data.products.find((p) => p.id === l.productId)
      return {
        id: l.id,
        at: l.at,
        sku: product?.sku ?? '',
        name: product?.name ?? '',
        movementType: l.movementType,
        qty: l.qty,
        unitCost: l.unitCost,
        value: round2(Math.abs(l.qty) * (l.unitCost || 0)),
        note: l.note,
      }
    })
}
