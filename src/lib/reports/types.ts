export type ReportKey =
  | 'inventory-summary'
  | 'inventory-valuation'
  | 'stock-movement'
  | 'low-stock'
  | 'out-of-stock'
  | 'inventory-aging'
  | 'warehouse-performance'
  | 'warehouse-utilization'
  | 'purchase-report'
  | 'supplier-performance'
  | 'sales-report'
  | 'customer-report'
  | 'stock-adjustment'
  | 'transfer-report'
  | 'batch-expiry'
  | 'serial-report'
  | 'returns-report'
  | 'order-fulfillment'
  | 'audit-report'
  | 'gst-summary'
  /** Legacy aliases kept for deep links */
  | 'stock-on-hand'
  | 'purchase-orders'
  | 'sales-orders'
  | 'transfers'

export interface ReportFilters {
  warehouseId: string
  categoryId: string
  from: string
  to: string
}

export type ReportRow = Record<string, string | number>

export interface ReportChartSeries {
  title: string
  kind: 'bar' | 'pie' | 'line'
  data: { name: string; value: number; value2?: number }[]
}

export interface BuiltReport {
  key: ReportKey
  rows: ReportRow[]
  chart?: ReportChartSeries
}
