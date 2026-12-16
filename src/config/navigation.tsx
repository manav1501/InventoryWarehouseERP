import type { LucideIcon } from 'lucide-react'
import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  Boxes,
  Building2,
  ClipboardList,
  FileBarChart,
  LayoutDashboard,
  Package,
  QrCode,
  Receipt,
  RotateCcw,
  Settings,
  Shield,
  ShoppingCart,
  Truck,
  Users,
  Warehouse,
} from 'lucide-react'
import { can } from '@/config/permissions'
import type { ModuleKey, RoleKey } from '@/types'

export type NavItem = {
  label: string
  to: string
  module: ModuleKey
  icon: LucideIcon
  children?: { label: string; to: string }[]
}

export const NAV: NavItem[] = [
  { label: 'Overview', to: '/app', module: 'dashboard', icon: LayoutDashboard },
  {
    label: 'Products',
    to: '/app/products',
    module: 'products',
    icon: Package,
    children: [
      { label: 'Catalog', to: '/app/products' },
      { label: 'Categories', to: '/app/categories' },
      { label: 'Brands', to: '/app/brands' },
      { label: 'UOM', to: '/app/uom' },
    ],
  },
  {
    label: 'Inventory',
    to: '/app/inventory',
    module: 'inventory',
    icon: Boxes,
    children: [
      { label: 'Balances', to: '/app/inventory' },
      { label: 'Adjustments', to: '/app/inventory/adjustments' },
      { label: 'Cycle counts', to: '/app/inventory/cycle-counts' },
      { label: 'Reconcile', to: '/app/inventory/reconcile' },
      { label: 'Aging', to: '/app/inventory/aging' },
      { label: 'Ledger', to: '/app/inventory/ledger' },
      { label: 'Valuation', to: '/app/inventory/valuation' },
    ],
  },
  {
    label: 'Warehouses',
    to: '/app/warehouses',
    module: 'warehouses',
    icon: Warehouse,
    children: [
      { label: 'Sites', to: '/app/warehouses' },
      { label: 'Locations', to: '/app/locations' },
    ],
  },
  { label: 'Stock Transfers', to: '/app/transfers', module: 'transfers', icon: ArrowLeftRight },
  {
    label: 'Procurement',
    to: '/app/procurement/orders',
    module: 'procurement',
    icon: ClipboardList,
    children: [
      { label: 'Requisitions', to: '/app/procurement/requisitions' },
      { label: 'Purchase orders', to: '/app/procurement/orders' },
      { label: 'Receipts', to: '/app/procurement/receipts' },
    ],
  },
  { label: 'Suppliers', to: '/app/suppliers', module: 'suppliers', icon: Truck },
  {
    label: 'Sales Orders',
    to: '/app/sales/orders',
    module: 'sales',
    icon: ShoppingCart,
    children: [
      { label: 'Orders', to: '/app/sales/orders' },
      { label: 'Shipments', to: '/app/sales/shipments' },
    ],
  },
  { label: 'Customers', to: '/app/customers', module: 'customers', icon: Building2 },
  { label: 'Returns', to: '/app/returns', module: 'returns', icon: RotateCcw },
  {
    label: 'Batch & Serial Tracking',
    to: '/app/batches',
    module: 'batch_serial',
    icon: Boxes,
    children: [
      { label: 'Batches', to: '/app/batches' },
      { label: 'Serials', to: '/app/serials' },
    ],
  },
  {
    label: 'Barcode Operations',
    to: '/app/barcode',
    module: 'barcode',
    icon: QrCode,
    children: [
      { label: 'Scan console', to: '/app/barcode' },
      { label: 'Labels', to: '/app/barcode/labels' },
      { label: 'History', to: '/app/barcode/history' },
    ],
  },
  {
    label: 'Finance',
    to: '/app/finance',
    module: 'finance',
    icon: Receipt,
    children: [
      { label: 'Overview', to: '/app/finance' },
      { label: 'Invoices', to: '/app/finance/invoices' },
      { label: 'Payments', to: '/app/finance/payments' },
      { label: 'Valuation', to: '/app/finance/valuation' },
      { label: 'Cost history', to: '/app/finance/cost-history' },
      { label: 'GST', to: '/app/finance/tax' },
      { label: 'Aging', to: '/app/finance/aging' },
    ],
  },
  { label: 'Reports', to: '/app/reports', module: 'reports', icon: FileBarChart },
  { label: 'Notifications', to: '/app/notifications', module: 'notifications', icon: Bell },
  {
    label: 'Users & Teams',
    to: '/app/users',
    module: 'users',
    icon: Users,
    children: [
      { label: 'People', to: '/app/users' },
      { label: 'Roles', to: '/app/roles' },
    ],
  },
  { label: 'Audit Logs', to: '/app/audit', module: 'audit', icon: Shield },
  { label: 'Settings', to: '/app/settings', module: 'settings', icon: Settings },
]

export const REPORTS = [
  { key: 'inventory-summary', name: 'Inventory summary', blurb: 'On-hand, available, and value by SKU and warehouse.' },
  { key: 'inventory-valuation', name: 'Inventory valuation', blurb: 'WAC vs FIFO from balances and ledger.' },
  { key: 'stock-movement', name: 'Stock movement', blurb: 'Ledger movements with date and warehouse filters.' },
  { key: 'low-stock', name: 'Low stock', blurb: 'SKUs above zero but at or under reorder.' },
  { key: 'out-of-stock', name: 'Out of stock', blurb: 'SKUs with zero available to promise.' },
  { key: 'inventory-aging', name: 'Inventory aging', blurb: 'Age buckets by last movement and valued on-hand.' },
  { key: 'warehouse-performance', name: 'Warehouse performance', blurb: 'GRNs, shipments, transfers, and adjustments by site.' },
  { key: 'warehouse-utilization', name: 'Warehouse utilization', blurb: 'Capacity vs on-hand utilization and value.' },
  { key: 'purchase-report', name: 'Purchase report', blurb: 'Purchase orders with tax and status.' },
  { key: 'supplier-performance', name: 'Supplier performance', blurb: 'Spend, on-time %, and quality rejects.' },
  { key: 'sales-report', name: 'Sales report', blurb: 'Sales orders with tax and status.' },
  { key: 'customer-report', name: 'Customer report', blurb: 'Revenue, outstanding, and order history.' },
  { key: 'stock-adjustment', name: 'Stock adjustment report', blurb: 'Posted and open inventory adjustments.' },
  { key: 'transfer-report', name: 'Transfer report', blurb: 'Inter-warehouse moves and in-transit qty.' },
  { key: 'batch-expiry', name: 'Batch expiry report', blurb: 'Lots ranked by days to expiry.' },
  { key: 'serial-report', name: 'Serial number report', blurb: 'Unit serials with status and event count.' },
  { key: 'returns-report', name: 'Returns report', blurb: 'Customer and supplier RMAs by disposition.' },
  { key: 'order-fulfillment', name: 'Order fulfillment', blurb: 'SO fulfillment rate and open vs shipped.' },
  { key: 'audit-report', name: 'Audit report', blurb: 'Append-only activity stream for reviews.' },
  { key: 'gst-summary', name: 'GST summary', blurb: 'CGST, SGST and IGST on invoices.' },
  // Legacy deep-link aliases (still resolvable by reportService)
  { key: 'stock-on-hand', name: 'Stock on hand (alias)', blurb: 'Alias for inventory summary.' },
  { key: 'purchase-orders', name: 'Purchase orders (alias)', blurb: 'Alias for purchase report.' },
  { key: 'sales-orders', name: 'Sales orders (alias)', blurb: 'Alias for sales report.' },
  { key: 'transfers', name: 'Transfers (alias)', blurb: 'Alias for transfer report.' },
] as const

export { BarChart3 }

/** Sidebar items the role may View (parent modules only). */
export function visibleNavFor(role: RoleKey) {
  return NAV.filter((item) => can(role, item.module, 'view'))
}
