import { inventoryAgingRows } from '@/lib/inventory/aggregates'
import { availableOf, round2 } from '@/lib/money'
import { supplierScorecard } from '@/lib/procurement/scorecard'
import { customerScorecard } from '@/lib/sales/scorecard'
import { availableQty, nameOf, scopedBalances, stockValue } from '@/lib/selectors'
import { fifo, weightedAverage } from '@/lib/services/valuationService'
import {
  warehouseOnHand,
  warehouseUtilization as whUtilPct,
  warehouseValue,
} from '@/lib/warehouse/metrics'
import type { DomainData } from '@/types'
import type { BuiltReport, ReportFilters, ReportKey, ReportRow } from '@/lib/reports/types'

const DAY = 86400000

function resolveKey(key: string): ReportKey {
  if (key === 'stock-on-hand') return 'inventory-summary'
  if (key === 'purchase-orders') return 'purchase-report'
  if (key === 'sales-orders') return 'sales-report'
  if (key === 'transfers') return 'transfer-report'
  return key as ReportKey
}

function inDateRange(iso: string, filters: ReportFilters) {
  if (!filters.from && !filters.to) return true
  const t = new Date(iso).getTime()
  if (filters.from && t < new Date(filters.from).getTime()) return false
  if (filters.to && t > new Date(filters.to).getTime() + DAY) return false
  return true
}

function productOk(data: DomainData, productId: string, filters: ReportFilters) {
  if (!filters.categoryId || filters.categoryId === 'all') return true
  return data.products.find((p) => p.id === productId)?.categoryId === filters.categoryId
}

function whOk(warehouseId: string, filters: ReportFilters) {
  return !filters.warehouseId || filters.warehouseId === 'all' || warehouseId === filters.warehouseId
}

export function buildReport(key: string, data: DomainData, filters: ReportFilters): BuiltReport {
  const resolved = resolveKey(key)
  switch (resolved) {
    case 'inventory-summary':
      return inventorySummary(data, filters)
    case 'inventory-valuation':
      return inventoryValuation(data, filters)
    case 'stock-movement':
      return stockMovement(data, filters)
    case 'low-stock':
      return stockHealth(data, filters, 'low')
    case 'out-of-stock':
      return stockHealth(data, filters, 'out')
    case 'inventory-aging':
      return inventoryAging(data, filters)
    case 'warehouse-performance':
      return warehousePerformance(data, filters)
    case 'warehouse-utilization':
      return warehouseUtilizationReport(data, filters)
    case 'purchase-report':
      return purchaseReport(data, filters)
    case 'supplier-performance':
      return supplierPerformance(data, filters)
    case 'sales-report':
      return salesReport(data, filters)
    case 'customer-report':
      return customerReport(data, filters)
    case 'stock-adjustment':
      return adjustmentReport(data, filters)
    case 'transfer-report':
      return transferReport(data, filters)
    case 'batch-expiry':
      return batchExpiry(data, filters)
    case 'serial-report':
      return serialReport(data, filters)
    case 'returns-report':
      return returnsReport(data, filters)
    case 'order-fulfillment':
      return fulfillmentReport(data, filters)
    case 'audit-report':
      return auditReport(data, filters)
    case 'gst-summary':
      return gstSummary(data, filters)
    default:
      return { key: resolved, rows: [] }
  }
}

function inventorySummary(data: DomainData, filters: ReportFilters): BuiltReport {
  const bals = scopedBalances(data, filters.warehouseId).filter((b) => productOk(data, b.productId, filters))
  const rows: ReportRow[] = bals.map((b) => {
    const p = data.products.find((x) => x.id === b.productId)
    return {
      SKU: p?.sku ?? '',
      Name: p?.name ?? '',
      Warehouse: nameOf(data.warehouses, b.warehouseId),
      Location: data.locations.find((l) => l.id === b.locationId)?.code ?? '',
      OnHand: b.onHand,
      Available: availableOf(b),
      Reserved: b.reserved,
      Damaged: b.damaged,
      Value: round2(b.onHand * b.unitCost),
    }
  })
  const byWh = data.warehouses
    .filter((w) => whOk(w.id, filters) && !w.deletedAt)
    .map((w) => ({
      name: w.code,
      value: Math.round(stockValue(bals.filter((b) => b.warehouseId === w.id))),
    }))
  return { key: 'inventory-summary', rows, chart: { title: 'Value by warehouse', kind: 'bar', data: byWh } }
}

function inventoryValuation(data: DomainData, filters: ReportFilters): BuiltReport {
  const bals = scopedBalances(data, filters.warehouseId).filter((b) => productOk(data, b.productId, filters))
  const wac = weightedAverage(filters.warehouseId, data, bals)
  const fifoResult = fifo(filters.warehouseId, data)
  const rows: ReportRow[] = wac.lines
    .filter((l) => productOk(data, l.productId, filters))
    .map((l) => ({
      SKU: l.sku,
      Name: l.name,
      Warehouse: l.warehouseName,
      OnHand: l.onHand,
      WAC_Unit: l.unitCost,
      WAC_Value: l.value,
      FIFO_Value: fifoResult.lines.find((f) => f.productId === l.productId && f.warehouseId === l.warehouseId)?.value ?? 0,
    }))
  return {
    key: 'inventory-valuation',
    rows,
    chart: {
      title: 'WAC vs FIFO total',
      kind: 'bar',
      data: [
        { name: 'WAC', value: Math.round(wac.total) },
        { name: 'FIFO', value: Math.round(fifoResult.total) },
      ],
    },
  }
}

function stockMovement(data: DomainData, filters: ReportFilters): BuiltReport {
  const rows: ReportRow[] = data.ledger
    .filter((l) => whOk(l.warehouseId, filters) && productOk(data, l.productId, filters) && inDateRange(l.at, filters))
    .slice(0, 500)
    .map((l) => ({
      When: l.at.slice(0, 16).replace('T', ' '),
      Type: l.movementType,
      SKU: data.products.find((p) => p.id === l.productId)?.sku ?? '',
      Warehouse: nameOf(data.warehouses, l.warehouseId),
      Qty: l.qty,
      UnitCost: l.unitCost,
      Ref: `${l.referenceType} ${l.referenceId}`,
      Note: l.note,
    }))
  const byType = new Map<string, number>()
  rows.forEach((r) => byType.set(String(r.Type), round2((byType.get(String(r.Type)) ?? 0) + Math.abs(Number(r.Qty)))))
  return {
    key: 'stock-movement',
    rows,
    chart: {
      title: 'Qty by movement type',
      kind: 'bar',
      data: [...byType.entries()].map(([name, value]) => ({ name, value })),
    },
  }
}

function stockHealth(data: DomainData, filters: ReportFilters, mode: 'low' | 'out'): BuiltReport {
  const bals = scopedBalances(data, filters.warehouseId)
  const rows: ReportRow[] = data.products
    .filter((p) => !p.deletedAt && p.status === 'active' && productOk(data, p.id, filters))
    .map((p) => {
      const avail = availableQty(bals, p.id)
      return { SKU: p.sku, Name: p.name, Available: avail, Reorder: p.reorderLevel, Status: avail <= 0 ? 'out' : avail <= p.reorderLevel ? 'low' : 'ok' }
    })
    .filter((r) => (mode === 'out' ? Number(r.Available) <= 0 : Number(r.Available) > 0 && Number(r.Available) <= Number(r.Reorder)))
  return {
    key: mode === 'out' ? 'out-of-stock' : 'low-stock',
    rows,
    chart: {
      title: mode === 'out' ? 'Out of stock count' : 'Low stock count',
      kind: 'bar',
      data: [{ name: mode, value: rows.length }],
    },
  }
}

function inventoryAging(data: DomainData, filters: ReportFilters): BuiltReport {
  const aging = inventoryAgingRows(data, filters.warehouseId).filter((r) => productOk(data, r.productId, filters))
  const rows: ReportRow[] = aging.map((r) => ({
    SKU: data.products.find((p) => p.id === r.productId)?.sku ?? '',
    Warehouse: nameOf(data.warehouses, r.warehouseId),
    Days: r.days,
    Bucket: r.bucket,
    OnHand: r.onHand,
    Value: Math.round(r.value),
    LastMove: r.lastMovementAt.slice(0, 10),
  }))
  const buckets = ['0-30', '31-60', '61-90', '90+'] as const
  return {
    key: 'inventory-aging',
    rows,
    chart: {
      title: 'Value by age bucket',
      kind: 'pie',
      data: buckets.map((b) => ({
        name: b,
        value: Math.round(aging.filter((r) => r.bucket === b).reduce((s, r) => s + r.value, 0)),
      })),
    },
  }
}

function warehousePerformance(data: DomainData, filters: ReportFilters): BuiltReport {
  const rows: ReportRow[] = data.warehouses
    .filter((w) => !w.deletedAt && whOk(w.id, filters))
    .map((w) => {
      const grns = data.goodsReceipts.filter((g) => g.warehouseId === w.id && inDateRange(g.receivedAt, filters)).length
      const ships = data.shipments.filter((s) => s.warehouseId === w.id && inDateRange(s.shippedAt, filters)).length
      const transfersOut = data.transfers.filter((t) => t.fromWarehouseId === w.id && inDateRange(t.requestedAt, filters)).length
      const transfersIn = data.transfers.filter((t) => t.toWarehouseId === w.id && inDateRange(t.requestedAt, filters)).length
      const adjusts = data.adjustments.filter((a) => a.warehouseId === w.id && inDateRange(a.createdAt, filters)).length
      return {
        Warehouse: w.code,
        Name: w.name,
        GRNs: grns,
        Shipments: ships,
        TransfersOut: transfersOut,
        TransfersIn: transfersIn,
        Adjustments: adjusts,
        Throughput: grns + ships + transfersOut + transfersIn,
      }
    })
  return {
    key: 'warehouse-performance',
    rows,
    chart: {
      title: 'Throughput by warehouse',
      kind: 'bar',
      data: rows.map((r) => ({ name: String(r.Warehouse), value: Number(r.Throughput) })),
    },
  }
}

function warehouseUtilizationReport(data: DomainData, filters: ReportFilters): BuiltReport {
  const rows: ReportRow[] = data.warehouses
    .filter((w) => !w.deletedAt && whOk(w.id, filters))
    .map((w) => ({
      Warehouse: w.code,
      Capacity: w.capacityUnits,
      OnHand: round2(warehouseOnHand(data.balances, w.id)),
      UtilizationPct: whUtilPct(w, data.balances),
      Value: Math.round(warehouseValue(data.balances, w.id)),
    }))
  return {
    key: 'warehouse-utilization',
    rows,
    chart: {
      title: 'Utilization %',
      kind: 'bar',
      data: rows.map((r) => ({ name: String(r.Warehouse), value: Number(r.UtilizationPct) })),
    },
  }
}

function purchaseReport(data: DomainData, filters: ReportFilters): BuiltReport {
  const rows: ReportRow[] = data.purchaseOrders
    .filter((p) => whOk(p.warehouseId, filters) && inDateRange(p.orderDate, filters))
    .filter((p) => p.lines.some((l) => productOk(data, l.productId, filters)))
    .map((p) => ({
      Number: p.number,
      Supplier: nameOf(data.suppliers, p.supplierId),
      Warehouse: nameOf(data.warehouses, p.warehouseId),
      Status: p.status,
      Ordered: p.orderDate.slice(0, 10),
      Subtotal: p.subtotal,
      Tax: p.taxTotal,
      Total: p.grandTotal,
    }))
  const byStatus = new Map<string, number>()
  rows.forEach((r) => byStatus.set(String(r.Status), (byStatus.get(String(r.Status)) ?? 0) + 1))
  return {
    key: 'purchase-report',
    rows,
    chart: { title: 'PO by status', kind: 'pie', data: [...byStatus.entries()].map(([name, value]) => ({ name, value })) },
  }
}

function supplierPerformance(data: DomainData, filters: ReportFilters): BuiltReport {
  const rows: ReportRow[] = data.suppliers
    .filter((s) => !s.deletedAt)
    .map((s) => {
      const card = supplierScorecard(data, s.id)
      return {
        Supplier: s.name,
        Orders: card.orderCount,
        Spend: card.spend,
        OnTimePct: card.onTimePct,
        QualityRejectPct: card.qualityRejectPct,
        OpenValue: card.openValue,
        Products: card.productCount,
      }
    })
    .filter((r) => Number(r.Orders) > 0 || Number(r.Spend) > 0)
  void filters
  return {
    key: 'supplier-performance',
    rows,
    chart: {
      title: 'Top spend',
      kind: 'bar',
      data: rows
        .slice()
        .sort((a, b) => Number(b.Spend) - Number(a.Spend))
        .slice(0, 8)
        .map((r) => ({ name: String(r.Supplier).slice(0, 14), value: Number(r.Spend) })),
    },
  }
}

function salesReport(data: DomainData, filters: ReportFilters): BuiltReport {
  const rows: ReportRow[] = data.salesOrders
    .filter((s) => whOk(s.warehouseId, filters) && inDateRange(s.orderDate, filters))
    .filter((s) => s.lines.some((l) => productOk(data, l.productId, filters)))
    .map((s) => ({
      Number: s.number,
      Customer: nameOf(data.customers, s.customerId),
      Warehouse: nameOf(data.warehouses, s.warehouseId),
      Status: s.status,
      Ordered: s.orderDate.slice(0, 10),
      Subtotal: s.subtotal,
      Tax: s.taxTotal,
      Total: s.grandTotal,
    }))
  const byStatus = new Map<string, number>()
  rows.forEach((r) => byStatus.set(String(r.Status), (byStatus.get(String(r.Status)) ?? 0) + 1))
  return {
    key: 'sales-report',
    rows,
    chart: { title: 'SO by status', kind: 'pie', data: [...byStatus.entries()].map(([name, value]) => ({ name, value })) },
  }
}

function customerReport(data: DomainData, filters: ReportFilters): BuiltReport {
  const rows: ReportRow[] = data.customers
    .filter((c) => !c.deletedAt)
    .map((c) => {
      const card = customerScorecard(data, c.id)
      return {
        Customer: c.name,
        Orders: card.orderCount,
        Revenue: card.revenue,
        Outstanding: card.outstanding,
        AvgOrder: card.aov,
        LastOrder: card.orders[0]?.orderDate.slice(0, 10) ?? '—',
      }
    })
    .filter((r) => Number(r.Orders) > 0 || Number(r.Revenue) > 0)
  void filters
  return {
    key: 'customer-report',
    rows,
    chart: {
      title: 'Top revenue',
      kind: 'bar',
      data: rows
        .slice()
        .sort((a, b) => Number(b.Revenue) - Number(a.Revenue))
        .slice(0, 8)
        .map((r) => ({ name: String(r.Customer).slice(0, 14), value: Number(r.Revenue) })),
    },
  }
}

function adjustmentReport(data: DomainData, filters: ReportFilters): BuiltReport {
  const rows: ReportRow[] = data.adjustments
    .filter((a) => whOk(a.warehouseId, filters) && inDateRange(a.createdAt, filters))
    .map((a) => ({
      Number: a.number,
      Warehouse: nameOf(data.warehouses, a.warehouseId),
      Status: a.status,
      Reason: a.reason,
      Lines: a.lines.length,
      QtyDelta: round2(a.lines.reduce((s, l) => s + l.qtyDelta, 0)),
      Created: a.createdAt.slice(0, 10),
    }))
  const byWh = new Map<string, number>()
  rows.forEach((r) => byWh.set(String(r.Warehouse), (byWh.get(String(r.Warehouse)) ?? 0) + 1))
  return {
    key: 'stock-adjustment',
    rows,
    chart: {
      title: 'Adjustments by warehouse',
      kind: 'bar',
      data: [...byWh.entries()].map(([name, value]) => ({ name: name.slice(0, 16), value })),
    },
  }
}

function transferReport(data: DomainData, filters: ReportFilters): BuiltReport {
  const rows: ReportRow[] = data.transfers
    .filter(
      (t) =>
        (whOk(t.fromWarehouseId, filters) || whOk(t.toWarehouseId, filters)) && inDateRange(t.requestedAt, filters),
    )
    .map((t) => ({
      Number: t.number,
      From: nameOf(data.warehouses, t.fromWarehouseId),
      To: nameOf(data.warehouses, t.toWarehouseId),
      Status: t.status,
      Qty: round2(t.lines.reduce((s, l) => s + l.qty, 0)),
      InTransit: round2(t.lines.reduce((s, l) => s + l.inTransitQty, 0)),
      Requested: t.requestedAt.slice(0, 10),
      Discrepancy: t.discrepancy,
    }))
  const byStatus = new Map<string, number>()
  rows.forEach((r) => byStatus.set(String(r.Status), (byStatus.get(String(r.Status)) ?? 0) + 1))
  return {
    key: 'transfer-report',
    rows,
    chart: { title: 'Transfers by status', kind: 'pie', data: [...byStatus.entries()].map(([name, value]) => ({ name, value })) },
  }
}

function batchExpiry(data: DomainData, filters: ReportFilters): BuiltReport {
  const now = new Date('2026-12-15').getTime()
  const rows: ReportRow[] = data.batches
    .filter((b) => whOk(b.warehouseId, filters) && productOk(data, b.productId, filters))
    .map((b) => {
      const days = Math.ceil((new Date(b.expiresOn).getTime() - now) / DAY)
      return {
        Lot: b.code,
        SKU: data.products.find((p) => p.id === b.productId)?.sku ?? '',
        Warehouse: nameOf(data.warehouses, b.warehouseId),
        Qty: b.qty,
        Expires: b.expiresOn.slice(0, 10),
        DaysLeft: days,
        Status: b.status,
        SupplierRef: b.supplierBatchRef || '—',
      }
    })
    .sort((a, b) => Number(a.DaysLeft) - Number(b.DaysLeft))
  return {
    key: 'batch-expiry',
    rows,
    chart: {
      title: 'Lots by urgency',
      kind: 'bar',
      data: [
        { name: 'Expired', value: rows.filter((r) => Number(r.DaysLeft) < 0).length },
        { name: '≤30d', value: rows.filter((r) => Number(r.DaysLeft) >= 0 && Number(r.DaysLeft) <= 30).length },
        { name: '>30d', value: rows.filter((r) => Number(r.DaysLeft) > 30).length },
      ],
    },
  }
}

function serialReport(data: DomainData, filters: ReportFilters): BuiltReport {
  const rows: ReportRow[] = data.serials
    .filter((s) => whOk(s.warehouseId, filters) && productOk(data, s.productId, filters))
    .map((s) => ({
      Serial: s.serial,
      SKU: data.products.find((p) => p.id === s.productId)?.sku ?? '',
      Warehouse: nameOf(data.warehouses, s.warehouseId),
      Status: s.status,
      Events: s.history.length,
    }))
  const byStatus = new Map<string, number>()
  rows.forEach((r) => byStatus.set(String(r.Status), (byStatus.get(String(r.Status)) ?? 0) + 1))
  return {
    key: 'serial-report',
    rows,
    chart: { title: 'Serials by status', kind: 'pie', data: [...byStatus.entries()].map(([name, value]) => ({ name, value })) },
  }
}

function returnsReport(data: DomainData, filters: ReportFilters): BuiltReport {
  const rows: ReportRow[] = data.returns
    .filter((r) => whOk(r.warehouseId, filters) && inDateRange(r.createdAt, filters))
    .map((r) => ({
      Number: r.number,
      Kind: r.kind,
      Status: r.status,
      Disposition: r.disposition ?? '—',
      Reason: r.reason,
      Party: nameOf([...data.customers, ...data.suppliers], r.partyId),
      Qty: round2(r.lines.reduce((s, l) => s + l.qty, 0)),
      Created: r.createdAt.slice(0, 10),
    }))
  return {
    key: 'returns-report',
    rows,
    chart: {
      title: 'Returns by disposition',
      kind: 'pie',
      data: ['restock', 'damaged', 'quarantine', '—'].map((d) => ({
        name: d,
        value: rows.filter((r) => String(r.Disposition) === d).length,
      })),
    },
  }
}

function fulfillmentReport(data: DomainData, filters: ReportFilters): BuiltReport {
  const sos = data.salesOrders.filter((s) => whOk(s.warehouseId, filters) && inDateRange(s.orderDate, filters) && s.status !== 'cancelled')
  const rows: ReportRow[] = sos.map((s) => ({
    Number: s.number,
    Customer: nameOf(data.customers, s.customerId),
    Status: s.status,
    Ordered: s.orderDate.slice(0, 10),
    Promised: s.promisedDate.slice(0, 10),
    Fulfilled: ['shipped', 'delivered', 'closed'].includes(s.status) ? 'Yes' : 'No',
    Total: s.grandTotal,
  }))
  const fulfilled = rows.filter((r) => r.Fulfilled === 'Yes').length
  const rate = rows.length ? round2((fulfilled / rows.length) * 100) : 100
  return {
    key: 'order-fulfillment',
    rows,
    chart: {
      title: `Fulfillment ${rate}%`,
      kind: 'pie',
      data: [
        { name: 'Fulfilled', value: fulfilled },
        { name: 'Open', value: rows.length - fulfilled },
      ],
    },
  }
}

function auditReport(data: DomainData, filters: ReportFilters): BuiltReport {
  const rows: ReportRow[] = data.audit
    .filter((a) => inDateRange(a.at, filters))
    .slice(0, 400)
    .map((a) => ({
      When: a.at.slice(0, 16).replace('T', ' '),
      User: a.userName,
      Module: a.module,
      Action: a.action,
      Entity: `${a.entityType} ${a.entityId}`,
      Summary: a.summary,
    }))
  const byModule = new Map<string, number>()
  rows.forEach((r) => byModule.set(String(r.Module), (byModule.get(String(r.Module)) ?? 0) + 1))
  return {
    key: 'audit-report',
    rows,
    chart: { title: 'Events by module', kind: 'bar', data: [...byModule.entries()].map(([name, value]) => ({ name, value })) },
  }
}

function gstSummary(data: DomainData, filters: ReportFilters): BuiltReport {
  const rows: ReportRow[] = data.invoices
    .filter((i) => inDateRange(i.issuedOn, filters))
    .map((i) => ({
      Number: i.number,
      Kind: i.kind,
      Status: i.status,
      Issued: i.issuedOn.slice(0, 10),
      Taxable: i.taxable,
      CGST: i.cgst,
      SGST: i.sgst,
      IGST: i.igst,
      Total: i.total,
    }))
  return {
    key: 'gst-summary',
    rows,
    chart: {
      title: 'Tax totals',
      kind: 'bar',
      data: [
        { name: 'CGST', value: Math.round(rows.reduce((s, r) => s + Number(r.CGST), 0)) },
        { name: 'SGST', value: Math.round(rows.reduce((s, r) => s + Number(r.SGST), 0)) },
        { name: 'IGST', value: Math.round(rows.reduce((s, r) => s + Number(r.IGST), 0)) },
      ],
    },
  }
}
