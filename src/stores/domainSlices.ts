import { PERMISSIONS, ROLE_LABEL } from '@/config/permissions'
import { createUniqueId } from '@/lib/id'
import { bulkPatchByIds, removeByIds, searchByText, softDeleteById, upsertById } from '@/stores/collection'
import { createSliceStore } from '@/stores/createSliceStore'
import type {
  Adjustment,
  AuditEntry,
  Balance,
  Batch,
  Brand,
  Category,
  Customer,
  GoodsReceipt,
  Invoice,
  LedgerEntry,
  Location,
  Notification,
  Payment,
  Product,
  ProductVariant,
  PurchaseOrder,
  Requisition,
  ReturnDoc,
  SalesOrder,
  Serial,
  Shipment,
  StockReservation,
  Supplier,
  Transfer,
  Uom,
  User,
  Warehouse,
  Zone,
} from '@/types'

const now = () => new Date().toISOString()

export const useUserStore = createSliceStore(['users'] as const, ({ getData, patch }) => ({
  roles: Object.keys(ROLE_LABEL) as (keyof typeof ROLE_LABEL)[],
  permissionMatrix: PERMISSIONS,
  roleLabel: ROLE_LABEL,
  upsertUser: (user: User) => patch({ users: upsertById(getData().users, user) }),
  softDeleteUser: (id: string) => patch({ users: softDeleteById(getData().users, id) }),
  bulkSetStatus: (ids: string[], status: User['status']) =>
    patch({ users: bulkPatchByIds(getData().users, ids, { status, updatedAt: now() }) }),
  searchUsers: (q: string) =>
    searchByText(getData().users, q, [(u) => u.name, (u) => u.email, (u) => u.roleName]),
  replaceAll: (users: User[]) => patch({ users }),
  nextUserId: () => createUniqueId('usr', getData().users.map((u) => u.id)),
}))

export const useProductStore = createSliceStore(
  ['products', 'categories', 'brands', 'uoms', 'variants'] as const,
  ({ getData, patch }) => ({
    upsertProduct: (product: Product) => patch({ products: upsertById(getData().products, product) }),
    softDeleteProduct: (id: string) => patch({ products: softDeleteById(getData().products, id) }),
    bulkSetProductStatus: (ids: string[], status: Product['status']) =>
      patch({ products: bulkPatchByIds(getData().products, ids, { status, updatedAt: now() }) }),
    searchProducts: (q: string) =>
      searchByText(getData().products, q, [(p) => p.sku, (p) => p.name, (p) => p.barcode]),
    upsertCategory: (row: Category) => patch({ categories: upsertById(getData().categories, row) }),
    upsertBrand: (row: Brand) => patch({ brands: upsertById(getData().brands, row) }),
    upsertUom: (row: Uom) => patch({ uoms: upsertById(getData().uoms, row) }),
    upsertVariant: (row: ProductVariant) => patch({ variants: upsertById(getData().variants, row) }),
    replaceAll: (slice: Partial<Pick<ReturnType<typeof getData>, 'products' | 'categories' | 'brands' | 'uoms' | 'variants'>>) =>
      patch(slice),
  }),
)

export const useInventoryStore = createSliceStore(
  ['balances', 'reservations', 'ledger', 'adjustments', 'cycleCounts'] as const,
  ({ getData, patch }) => ({
    upsertBalance: (row: Balance) => patch({ balances: upsertById(getData().balances, row) }),
    upsertReservation: (row: StockReservation) =>
      patch({ reservations: upsertById(getData().reservations, row) }),
    appendLedger: (entry: LedgerEntry) =>
      patch({ ledger: [entry, ...getData().ledger].slice(0, 5000) }),
    upsertAdjustment: (row: Adjustment) => patch({ adjustments: upsertById(getData().adjustments, row) }),
    searchBalances: (q: string) => {
      const products = new Map(getData().products.map((p) => [p.id, p]))
      return searchByText(getData().balances, q, [(b) => products.get(b.productId)?.sku, (b) => products.get(b.productId)?.name])
    },
    replaceAll: (slice: Partial<Pick<ReturnType<typeof getData>, 'balances' | 'reservations' | 'ledger' | 'adjustments' | 'cycleCounts'>>) =>
      patch(slice),
  }),
)

export const useWarehouseStore = createSliceStore(['warehouses'] as const, ({ getData, patch }) => ({
  upsertWarehouse: (row: Warehouse) => patch({ warehouses: upsertById(getData().warehouses, row) }),
  softDeleteWarehouse: (id: string) => patch({ warehouses: softDeleteById(getData().warehouses, id) }),
  searchWarehouses: (q: string) =>
    searchByText(getData().warehouses, q, [(w) => w.code, (w) => w.name, (w) => w.city]),
  replaceAll: (warehouses: Warehouse[]) => patch({ warehouses }),
}))

export const useLocationStore = createSliceStore(['zones', 'locations'] as const, ({ getData, patch }) => ({
  upsertZone: (row: Zone) => patch({ zones: upsertById(getData().zones, row) }),
  upsertLocation: (row: Location) => patch({ locations: upsertById(getData().locations, row) }),
  removeLocations: (ids: string[]) => patch({ locations: removeByIds(getData().locations, ids) }),
  searchLocations: (q: string) =>
    searchByText(getData().locations, q, [(l) => l.code, (l) => l.name, (l) => l.aisle]),
  replaceAll: (slice: Partial<Pick<ReturnType<typeof getData>, 'zones' | 'locations'>>) => patch(slice),
}))

export const useSupplierStore = createSliceStore(['suppliers'] as const, ({ getData, patch }) => ({
  upsertSupplier: (row: Supplier) => patch({ suppliers: upsertById(getData().suppliers, row) }),
  softDeleteSupplier: (id: string) => patch({ suppliers: softDeleteById(getData().suppliers, id) }),
  searchSuppliers: (q: string) =>
    searchByText(getData().suppliers, q, [(s) => s.code, (s) => s.name, (s) => s.gstin]),
  replaceAll: (suppliers: Supplier[]) => patch({ suppliers }),
}))

export const useCustomerStore = createSliceStore(['customers'] as const, ({ getData, patch }) => ({
  upsertCustomer: (row: Customer) => patch({ customers: upsertById(getData().customers, row) }),
  softDeleteCustomer: (id: string) => patch({ customers: softDeleteById(getData().customers, id) }),
  searchCustomers: (q: string) =>
    searchByText(getData().customers, q, [(c) => c.code, (c) => c.name, (c) => c.gstin]),
  replaceAll: (customers: Customer[]) => patch({ customers }),
}))

export const useProcurementStore = createSliceStore(
  ['requisitions', 'purchaseOrders', 'goodsReceipts'] as const,
  ({ getData, patch }) => ({
    upsertRequisition: (row: Requisition) => patch({ requisitions: upsertById(getData().requisitions, row) }),
    upsertPurchaseOrder: (row: PurchaseOrder) =>
      patch({ purchaseOrders: upsertById(getData().purchaseOrders, row) }),
    upsertGoodsReceipt: (row: GoodsReceipt) =>
      patch({ goodsReceipts: upsertById(getData().goodsReceipts, row) }),
    searchPurchaseOrders: (q: string) =>
      searchByText(getData().purchaseOrders, q, [(p) => p.number, (p) => p.status]),
    replaceAll: (slice: Partial<Pick<ReturnType<typeof getData>, 'requisitions' | 'purchaseOrders' | 'goodsReceipts'>>) =>
      patch(slice),
  }),
)

export const useSalesStore = createSliceStore(
  ['salesOrders', 'shipments'] as const,
  ({ getData, patch }) => ({
    upsertSalesOrder: (row: SalesOrder) => patch({ salesOrders: upsertById(getData().salesOrders, row) }),
    upsertShipment: (row: Shipment) => patch({ shipments: upsertById(getData().shipments, row) }),
    searchSalesOrders: (q: string) =>
      searchByText(getData().salesOrders, q, [(s) => s.number, (s) => s.status]),
    replaceAll: (slice: Partial<Pick<ReturnType<typeof getData>, 'salesOrders' | 'shipments'>>) => patch(slice),
  }),
)

export const useTransferStore = createSliceStore(['transfers'] as const, ({ getData, patch }) => ({
  upsertTransfer: (row: Transfer) => patch({ transfers: upsertById(getData().transfers, row) }),
  searchTransfers: (q: string) =>
    searchByText(getData().transfers, q, [(t) => t.number, (t) => t.status]),
  replaceAll: (transfers: Transfer[]) => patch({ transfers }),
}))

export const useBatchStore = createSliceStore(['batches'] as const, ({ getData, patch }) => ({
  upsertBatch: (row: Batch) => patch({ batches: upsertById(getData().batches, row) }),
  searchBatches: (q: string) => searchByText(getData().batches, q, [(b) => b.code]),
  replaceAll: (batches: Batch[]) => patch({ batches }),
}))

export const useSerialStore = createSliceStore(['serials'] as const, ({ getData, patch }) => ({
  upsertSerial: (row: Serial) => patch({ serials: upsertById(getData().serials, row) }),
  searchSerials: (q: string) => searchByText(getData().serials, q, [(s) => s.serial]),
  replaceAll: (serials: Serial[]) => patch({ serials }),
}))

export const useReturnsStore = createSliceStore(['returns'] as const, ({ getData, patch }) => ({
  upsertReturn: (row: ReturnDoc) => patch({ returns: upsertById(getData().returns, row) }),
  searchReturns: (q: string) => searchByText(getData().returns, q, [(r) => r.number, (r) => r.reason]),
  replaceAll: (returns: ReturnDoc[]) => patch({ returns }),
}))

export const useFinanceStore = createSliceStore(
  ['invoices', 'payments', 'taxConfig', 'company'] as const,
  ({ getData, patch }) => ({
    upsertInvoice: (row: Invoice) => patch({ invoices: upsertById(getData().invoices, row) }),
    upsertPayment: (row: Payment) => patch({ payments: upsertById(getData().payments, row) }),
    searchInvoices: (q: string) => searchByText(getData().invoices, q, [(i) => i.number]),
    replaceAll: (slice: Partial<Pick<ReturnType<typeof getData>, 'invoices' | 'payments' | 'taxConfig' | 'company'>>) =>
      patch(slice),
  }),
)

export const useNotificationStore = createSliceStore(['notifications'] as const, ({ getData, patch }) => ({
  upsertNotification: (row: Notification) =>
    patch({ notifications: [row, ...getData().notifications.filter((n) => n.id !== row.id)].slice(0, 500) }),
  markRead: (id: string) =>
    patch({
      notifications: getData().notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }),
  markAllRead: () =>
    patch({ notifications: getData().notifications.map((n) => ({ ...n, read: true })) }),
  removeNotifications: (ids: string[]) =>
    patch({ notifications: removeByIds(getData().notifications, ids) }),
  replaceAll: (notifications: Notification[]) => patch({ notifications }),
}))

export const useAuditStore = createSliceStore(['audit'] as const, ({ getData, patch }) => ({
  append: (entry: AuditEntry) => patch({ audit: [entry, ...getData().audit].slice(0, 5000) }),
  searchAudit: (q: string) =>
    searchByText(getData().audit, q, [(a) => a.summary, (a) => a.entityType, (a) => a.userName]),
  replaceAll: (audit: AuditEntry[]) => patch({ audit: audit.slice(0, 5000) }),
}))
